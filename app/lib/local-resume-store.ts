"use client";

import {
  cloneResumeDocument,
  copyResumeTitle,
  createResumeDocument,
  createResumeExport,
  normalizeResumeDocument,
  normalizeResumeListQuery,
  parseResumeImport,
  type ResumeDocument,
  type ResumeExportEnvelope,
  type ResumeImportEnvelope,
  type ResumeLibraryStats,
  type ResumeListItem,
  type ResumeListQuery,
  type ResumeListResult,
  type ResumeListSort,
} from "./resume-model";

export const LOCAL_RESUME_LIMIT = 20;
export const LOCAL_RESUME_DATABASE_NAME = "jianye-resume-studio";
export const LOCAL_RESUME_DATABASE_VERSION = 1;

const DOCUMENT_STORE = "documents";
const ASSET_STORE = "assets";
const CHANGE_CHANNEL = "jianye-resume-studio:changes";
const CHANGE_STORAGE_KEY = "jianye-resume-studio:last-change";
const MAX_AVATAR_BYTES = 2_000_000;
const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type LocalResumeErrorCode =
  | "unavailable"
  | "blocked"
  | "quota"
  | "not_found"
  | "conflict"
  | "limit"
  | "invalid_data"
  | "transaction"
  | "unknown";

export class LocalResumeStoreError extends Error {
  readonly code: LocalResumeErrorCode;
  override readonly cause: unknown;

  constructor(
    code: LocalResumeErrorCode,
    message: string,
    options: { cause?: unknown } = {},
  ) {
    super(message);
    this.name = "LocalResumeStoreError";
    this.code = code;
    this.cause = options.cause;
  }
}

export class LocalResumeStorageError extends LocalResumeStoreError {
  readonly operation?: string;

  constructor(
    message = "无法访问设备上的简历数据",
    options: { cause?: unknown; code?: LocalResumeErrorCode; operation?: string } = {},
  ) {
    super(options.code ?? "unknown", message, options);
    this.name = "LocalResumeStorageError";
    this.operation = options.operation;
  }
}

export class LocalResumeUnavailableError extends LocalResumeStorageError {
  constructor(cause?: unknown) {
    super("当前环境不支持设备本地存储", { cause, code: "unavailable" });
    this.name = "LocalResumeUnavailableError";
  }
}

export class LocalResumeBlockedError extends LocalResumeStorageError {
  constructor(cause?: unknown) {
    super("本地数据库被其他页面占用，请关闭旧页面后重试", {
      cause,
      code: "blocked",
    });
    this.name = "LocalResumeBlockedError";
  }
}

export class LocalResumeQuotaError extends LocalResumeStorageError {
  constructor(cause?: unknown) {
    super("设备存储空间不足，无法保存简历", { cause, code: "quota" });
    this.name = "LocalResumeQuotaError";
  }
}

export class LocalResumeConflictError extends LocalResumeStoreError {
  readonly resumeId: string;
  readonly expectedRevision: number;
  readonly actualRevision: number;
  readonly currentDocument: ResumeDocument;

  constructor(
    resumeId: string,
    expectedRevision: number,
    currentDocument: ResumeDocument,
  ) {
    super("conflict", "这份简历已在另一个页面更新，请先加载最新版本");
    this.name = "LocalResumeConflictError";
    this.resumeId = resumeId;
    this.expectedRevision = expectedRevision;
    this.actualRevision = currentDocument.revision;
    this.currentDocument = cloneResumeDocument(currentDocument);
  }
}

export class LocalResumeLimitError extends LocalResumeStoreError {
  readonly limit = LOCAL_RESUME_LIMIT;

  constructor() {
    super("limit", `每台设备最多保存 ${LOCAL_RESUME_LIMIT} 份简历`);
    this.name = "LocalResumeLimitError";
  }
}

export class LocalResumeNotFoundError extends LocalResumeStoreError {
  readonly resumeId: string;

  constructor(resumeId: string) {
    super("not_found", "未找到这份简历");
    this.name = "LocalResumeNotFoundError";
    this.resumeId = resumeId;
  }
}

export class LocalResumeDataError extends LocalResumeStoreError {
  constructor(message = "本地简历数据已损坏", cause?: unknown) {
    super("invalid_data", message, { cause });
    this.name = "LocalResumeDataError";
  }
}

export type LocalResumeChangeType =
  | "created"
  | "updated"
  | "deleted"
  | "cleared";

export type LocalResumeChangeEvent = {
  type: LocalResumeChangeType;
  resumeId: string | null;
  revision?: number;
  timestamp: string;
  origin: string;
};

export type LocalResumeChangeListener = (event: LocalResumeChangeEvent) => void;

export type LocalResumeWithAvatar = {
  document: ResumeDocument;
  avatar: Blob | null;
};

export type LocalResumeLibrarySnapshot = {
  documents: Map<string, ResumeDocument>;
  avatars: Map<string, Blob>;
};

export type LocalResumeStoreOptions = {
  databaseName?: string;
  now?: () => Date;
  origin?: string;
};

type AvatarRecord = {
  resumeId: string;
  blob: Blob;
  updatedAt: string;
};

/**
 * IndexedDB-backed repository. Constructing it is safe during SSR; methods
 * reject with LocalResumeUnavailableError if called outside a browser.
 */
export class LocalResumeStore {
  private readonly databaseName: string;
  private readonly now: () => Date;
  private readonly origin: string;
  private databasePromise: Promise<IDBDatabase> | undefined;
  private broadcastChannel: BroadcastChannel | undefined;
  private listeners = new Set<LocalResumeChangeListener>();
  private notificationsInitialized = false;
  private storageListener: ((event: StorageEvent) => void) | undefined;

  constructor(options: LocalResumeStoreOptions = {}) {
    this.databaseName = options.databaseName ?? LOCAL_RESUME_DATABASE_NAME;
    this.now = options.now ?? (() => new Date());
    this.origin = options.origin ?? createOriginId();
  }

  static isSupported(): boolean {
    return typeof globalThis.indexedDB !== "undefined";
  }

  isSupported(): boolean {
    return LocalResumeStore.isSupported();
  }

  subscribe(listener: LocalResumeChangeListener): () => void {
    this.listeners.add(listener);
    this.initializeNotifications();
    return () => {
      this.listeners.delete(listener);
    };
  }

  async create(title?: string): Promise<ResumeDocument> {
    const document = createInputDocument(title, this.validNow());
    const saved = await this.withTransaction(
      [DOCUMENT_STORE],
      "readwrite",
      "create",
      async (transaction) => {
        const store = transaction.objectStore(DOCUMENT_STORE);
        await assertBelowLimit(store);
        await requestResult(store.add(document));
        return cloneResumeDocument(document);
      },
    );
    this.notify("created", saved);
    return saved;
  }

  async list(query: ResumeListQuery = {}): Promise<ResumeListResult> {
    const documents = await this.listDocuments();
    return listResumeDocuments(documents, query);
  }

  async listDocuments(): Promise<ResumeDocument[]> {
    return this.withTransaction(
      [DOCUMENT_STORE],
      "readonly",
      "list",
      async (transaction) => {
        const values = await requestResult<unknown[]>(
          transaction.objectStore(DOCUMENT_STORE).getAll(),
        );
        return values.map((value) => this.normalizeStoredDocument(value));
      },
    );
  }

  async get(resumeId: string): Promise<ResumeDocument | null> {
    validateResumeId(resumeId);
    return this.withTransaction(
      [DOCUMENT_STORE],
      "readonly",
      "get",
      async (transaction) => {
        const value = await requestResult<unknown>(
          transaction.objectStore(DOCUMENT_STORE).get(resumeId),
        );
        return value === undefined ? null : this.normalizeStoredDocument(value);
      },
    );
  }

  async require(resumeId: string): Promise<ResumeDocument> {
    const document = await this.get(resumeId);
    if (!document) throw new LocalResumeNotFoundError(resumeId);
    return document;
  }

  async getWithAvatar(resumeId: string): Promise<LocalResumeWithAvatar> {
    validateResumeId(resumeId);
    return this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readonly",
      "getWithAvatar",
      async (transaction) => {
        const [value, avatarRecord] = await Promise.all([
          requestResult<unknown>(transaction.objectStore(DOCUMENT_STORE).get(resumeId)),
          requestResult<AvatarRecord | undefined>(
            transaction.objectStore(ASSET_STORE).get(resumeId),
          ),
        ]);
        if (value === undefined) throw new LocalResumeNotFoundError(resumeId);
        const document = this.normalizeStoredDocument(value);
        const avatar = avatarRecord?.blob instanceof Blob ? avatarRecord.blob : null;
        return {
          document: { ...document, hasAvatar: Boolean(avatar) },
          avatar,
        };
      },
    );
  }

  async has(resumeId: string): Promise<boolean> {
    return (await this.get(resumeId)) !== null;
  }

  async save(
    document: ResumeDocument,
    expectedRevision = document.revision,
  ): Promise<ResumeDocument> {
    validateExpectedRevision(expectedRevision);
    const candidate = normalizeInputDocument(document);
    const saved = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "save",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        const stored = await requestResult<unknown>(documentStore.get(candidate.id));
        if (stored === undefined) throw new LocalResumeNotFoundError(candidate.id);
        const current = this.normalizeStoredDocument(stored);
        assertRevision(current, expectedRevision);
        const avatar = await requestResult<AvatarRecord | undefined>(
          transaction.objectStore(ASSET_STORE).get(candidate.id),
        );
        const next: ResumeDocument = {
          ...candidate,
          createdAt: current.createdAt,
          updatedAt: this.timestamp(),
          revision: current.revision + 1,
          hasAvatar: Boolean(avatar?.blob),
          avatarDataUrl: null,
        };
        await requestResult(documentStore.put(next));
        return cloneResumeDocument(next);
      },
    );
    this.notify("updated", saved);
    return saved;
  }

  /** Explicit force-save for a user-confirmed conflict resolution. */
  async overwrite(document: ResumeDocument): Promise<ResumeDocument> {
    const current = await this.require(document.id);
    return this.save({ ...document, revision: current.revision }, current.revision);
  }

  async rename(
    resumeId: string,
    title: string,
    expectedRevision?: number,
  ): Promise<ResumeDocument> {
    const saved = await this.updateDocument(
      resumeId,
      expectedRevision,
      (current) => ({ ...current, title }),
      "rename",
    );
    return saved;
  }

  async updateTitle(
    resumeId: string,
    expectedRevision: number,
    title: string,
  ): Promise<ResumeDocument> {
    return this.rename(resumeId, title, expectedRevision);
  }

  async copy(resumeId: string, title?: string): Promise<ResumeDocument> {
    validateResumeId(resumeId);
    const saved = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "copy",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        await assertBelowLimit(documentStore);
        const stored = await requestResult<unknown>(documentStore.get(resumeId));
        if (stored === undefined) throw new LocalResumeNotFoundError(resumeId);
        const source = this.normalizeStoredDocument(stored);
        const timestamp = this.timestamp();
        const duplicate = createInputDocument(
          title ?? copyResumeTitle(source.title),
          new Date(timestamp),
        );
        duplicate.content = cloneResumeDocument(source).content;
        duplicate.profileAlignment = source.profileAlignment;
        duplicate.hasAvatar = source.hasAvatar;
        await requestResult(documentStore.add(duplicate));

        const assetStore = transaction.objectStore(ASSET_STORE);
        const avatarRecord = await requestResult<AvatarRecord | undefined>(
          assetStore.get(resumeId),
        );
        if (avatarRecord?.blob) {
          await requestResult(
            assetStore.put({
              resumeId: duplicate.id,
              blob: avatarRecord.blob,
              updatedAt: timestamp,
            } satisfies AvatarRecord),
          );
        } else {
          duplicate.hasAvatar = false;
          await requestResult(documentStore.put(duplicate));
        }
        return cloneResumeDocument(duplicate);
      },
    );
    this.notify("created", saved);
    return saved;
  }

  async delete(resumeId: string): Promise<void> {
    validateResumeId(resumeId);
    await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "delete",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        const key = await requestResult<IDBValidKey | undefined>(
          documentStore.getKey(resumeId),
        );
        if (key === undefined) throw new LocalResumeNotFoundError(resumeId);
        await Promise.all([
          requestResult(documentStore.delete(resumeId)),
          requestResult(transaction.objectStore(ASSET_STORE).delete(resumeId)),
        ]);
      },
    );
    this.notify("deleted", null, resumeId);
  }

  async remove(resumeId: string): Promise<void> {
    return this.delete(resumeId);
  }

  async clear(): Promise<void> {
    await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "clear",
      async (transaction) => {
        await Promise.all([
          requestResult(transaction.objectStore(DOCUMENT_STORE).clear()),
          requestResult(transaction.objectStore(ASSET_STORE).clear()),
        ]);
      },
    );
    this.notify("cleared", null, null);
  }

  async import(value: unknown): Promise<ResumeDocument> {
    const envelope = parseImportValue(value);
    const avatar = envelope.avatar ? dataUrlToBlob(envelope.avatar) : null;
    if (avatar) validateAvatarBlob(avatar);
    const document = createInputDocument(envelope.title, this.validNow());
    document.profileAlignment = envelope.profileAlignment;
    document.content = envelope.content;
    document.hasAvatar = Boolean(avatar);

    const saved = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "import",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        await assertBelowLimit(documentStore);
        await requestResult(documentStore.add(document));
        if (avatar) {
          await requestResult(
            transaction.objectStore(ASSET_STORE).put({
              resumeId: document.id,
              blob: avatar,
              updatedAt: document.updatedAt,
            } satisfies AvatarRecord),
          );
        }
        return cloneResumeDocument(document);
      },
    );
    this.notify("created", saved);
    return saved;
  }

  async importResume(value: unknown): Promise<ResumeDocument> {
    return this.import(value);
  }

  async replaceImport(
    resumeId: string,
    expectedRevision: number,
    value: unknown,
  ): Promise<ResumeDocument> {
    const envelope = parseImportValue(value);
    const avatar = envelope.avatar ? dataUrlToBlob(envelope.avatar) : null;
    if (avatar) validateAvatarBlob(avatar);
    const saved = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "replaceImport",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        const stored = await requestResult<unknown>(documentStore.get(resumeId));
        if (stored === undefined) throw new LocalResumeNotFoundError(resumeId);
        const current = this.normalizeStoredDocument(stored);
        assertRevision(current, expectedRevision);
        const next: ResumeDocument = {
          ...current,
          title: envelope.title,
          profileAlignment: envelope.profileAlignment,
          content: envelope.content,
          hasAvatar: Boolean(avatar),
          revision: current.revision + 1,
          updatedAt: this.timestamp(),
        };
        await requestResult(documentStore.put(next));
        const assetStore = transaction.objectStore(ASSET_STORE);
        if (avatar) {
          await requestResult(
            assetStore.put({
              resumeId,
              blob: avatar,
              updatedAt: next.updatedAt,
            } satisfies AvatarRecord),
          );
        } else {
          await requestResult(assetStore.delete(resumeId));
        }
        return cloneResumeDocument(next);
      },
    );
    this.notify("updated", saved);
    return saved;
  }

  /** Exports and records one successful export atomically. */
  async export(resumeId: string): Promise<ResumeExportEnvelope> {
    validateResumeId(resumeId);
    const result = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "export",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        const stored = await requestResult<unknown>(documentStore.get(resumeId));
        if (stored === undefined) throw new LocalResumeNotFoundError(resumeId);
        const current = this.normalizeStoredDocument(stored);
        const avatarRecord = await requestResult<AvatarRecord | undefined>(
          transaction.objectStore(ASSET_STORE).get(resumeId),
        );
        const next: ResumeDocument = {
          ...current,
          exportCount: current.exportCount + 1,
          revision: current.revision + 1,
          updatedAt: this.timestamp(),
          hasAvatar: Boolean(avatarRecord?.blob),
        };
        await requestResult(documentStore.put(next));
        return { document: next, avatar: avatarRecord?.blob ?? null };
      },
    );
    const avatarDataUrl = result.avatar ? await blobToDataUrl(result.avatar) : null;
    this.notify("updated", result.document);
    return createResumeExport(result.document, avatarDataUrl);
  }

  async exportResume(resumeId: string): Promise<ResumeExportEnvelope> {
    return this.export(resumeId);
  }

  async exportJson(resumeId: string, pretty = true): Promise<string> {
    const envelope = await this.export(resumeId);
    return JSON.stringify(envelope, null, pretty ? 2 : undefined);
  }

  async recordExport(resumeId: string): Promise<ResumeDocument> {
    return this.updateDocument(
      resumeId,
      undefined,
      (current) => ({ ...current, exportCount: current.exportCount + 1 }),
      "recordExport",
    );
  }

  async getAvatar(resumeId: string): Promise<Blob | null> {
    validateResumeId(resumeId);
    return this.withTransaction(
      [ASSET_STORE],
      "readonly",
      "getAvatar",
      async (transaction) => {
        const record = await requestResult<AvatarRecord | undefined>(
          transaction.objectStore(ASSET_STORE).get(resumeId),
        );
        return record?.blob instanceof Blob ? record.blob : null;
      },
    );
  }

  async setAvatar(
    resumeId: string,
    avatar: Blob | null,
    expectedRevision?: number,
  ): Promise<ResumeDocument> {
    validateResumeId(resumeId);
    if (avatar) validateAvatarBlob(avatar);
    const saved = await this.withTransaction(
      [DOCUMENT_STORE, ASSET_STORE],
      "readwrite",
      "setAvatar",
      async (transaction) => {
        const documentStore = transaction.objectStore(DOCUMENT_STORE);
        const stored = await requestResult<unknown>(documentStore.get(resumeId));
        if (stored === undefined) throw new LocalResumeNotFoundError(resumeId);
        const current = this.normalizeStoredDocument(stored);
        if (expectedRevision !== undefined) assertRevision(current, expectedRevision);
        const timestamp = this.timestamp();
        const next: ResumeDocument = {
          ...current,
          hasAvatar: Boolean(avatar),
          revision: current.revision + 1,
          updatedAt: timestamp,
        };
        const assetStore = transaction.objectStore(ASSET_STORE);
        if (avatar) {
          await requestResult(
            assetStore.put({ resumeId, blob: avatar, updatedAt: timestamp } satisfies AvatarRecord),
          );
        } else {
          await requestResult(assetStore.delete(resumeId));
        }
        await requestResult(documentStore.put(next));
        return cloneResumeDocument(next);
      },
    );
    this.notify("updated", saved);
    return saved;
  }

  async setAvatarDataUrl(
    resumeId: string,
    dataUrl: string | null,
    expectedRevision?: number,
  ): Promise<ResumeDocument> {
    return this.setAvatar(
      resumeId,
      dataUrl ? dataUrlToBlob(dataUrl) : null,
      expectedRevision,
    );
  }

  async putAvatar(document: ResumeDocument, avatar: Blob): Promise<ResumeDocument> {
    return this.setAvatar(document.id, avatar, document.revision);
  }

  async deleteAvatar(document: ResumeDocument): Promise<ResumeDocument> {
    return this.setAvatar(document.id, null, document.revision);
  }

  async stats(): Promise<ResumeLibraryStats> {
    return summarizeResumeDocuments(await this.listDocuments());
  }

  async loadLibrary(): Promise<LocalResumeLibrarySnapshot> {
    const documents = await this.listDocuments();
    const avatars = new Map<string, Blob>();
    const avatarRecords = await this.withTransaction(
      [ASSET_STORE],
      "readonly",
      "loadLibrary",
      async (transaction) =>
        requestResult<AvatarRecord[]>(transaction.objectStore(ASSET_STORE).getAll()),
    );
    for (const record of avatarRecords) {
      if (record?.resumeId && record.blob instanceof Blob) {
        avatars.set(record.resumeId, record.blob);
      }
    }
    return {
      documents: new Map(documents.map((document) => [document.id, document])),
      avatars,
    };
  }

  async retry(): Promise<LocalResumeLibrarySnapshot> {
    await this.closeDatabase();
    return this.loadLibrary();
  }

  async close(): Promise<void> {
    await this.closeDatabase();
    this.broadcastChannel?.close();
    this.broadcastChannel = undefined;
    if (this.storageListener && typeof globalThis.removeEventListener === "function") {
      globalThis.removeEventListener("storage", this.storageListener as EventListener);
    }
    this.storageListener = undefined;
    this.notificationsInitialized = false;
    this.listeners.clear();
  }

  private async updateDocument(
    resumeId: string,
    expectedRevision: number | undefined,
    update: (document: ResumeDocument) => ResumeDocument,
    operation: string,
  ): Promise<ResumeDocument> {
    validateResumeId(resumeId);
    if (expectedRevision !== undefined) validateExpectedRevision(expectedRevision);
    const saved = await this.withTransaction(
      [DOCUMENT_STORE],
      "readwrite",
      operation,
      async (transaction) => {
        const store = transaction.objectStore(DOCUMENT_STORE);
        const stored = await requestResult<unknown>(store.get(resumeId));
        if (stored === undefined) throw new LocalResumeNotFoundError(resumeId);
        const current = this.normalizeStoredDocument(stored);
        if (expectedRevision !== undefined) assertRevision(current, expectedRevision);
        const candidate = normalizeInputDocument(update(cloneResumeDocument(current)));
        if (candidate.id !== current.id) {
          throw new LocalResumeDataError("更新时不能修改简历 ID");
        }
        const next: ResumeDocument = {
          ...candidate,
          createdAt: current.createdAt,
          revision: current.revision + 1,
          updatedAt: this.timestamp(),
        };
        await requestResult(store.put(next));
        return cloneResumeDocument(next);
      },
    );
    this.notify("updated", saved);
    return saved;
  }

  private normalizeStoredDocument(value: unknown): ResumeDocument {
    try {
      return normalizeResumeDocument(value);
    } catch (error) {
      if (error instanceof LocalResumeStoreError) throw error;
      throw new LocalResumeDataError("本地简历数据已损坏", error);
    }
  }

  private validNow(): Date {
    const value = this.now();
    if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
      throw new LocalResumeDataError("时间提供器返回了无效值");
    }
    return value;
  }

  private timestamp(): string {
    return this.validNow().toISOString();
  }

  private async database(): Promise<IDBDatabase> {
    if (!LocalResumeStore.isSupported()) throw new LocalResumeUnavailableError();
    if (!this.databasePromise) {
      this.databasePromise = openLocalResumeDatabase(this.databaseName).catch((error) => {
        this.databasePromise = undefined;
        throw error;
      });
    }
    return this.databasePromise;
  }

  private async closeDatabase(): Promise<void> {
    const pending = this.databasePromise;
    this.databasePromise = undefined;
    if (!pending) return;
    try {
      (await pending).close();
    } catch {
      // A failed open has no connection to close.
    }
  }

  private async withTransaction<T>(
    stores: string[],
    mode: IDBTransactionMode,
    operation: string,
    action: (transaction: IDBTransaction) => Promise<T>,
  ): Promise<T> {
    const database = await this.database();
    let transaction: IDBTransaction;
    try {
      transaction = database.transaction(stores, mode, { durability: "strict" });
    } catch (error) {
      // Safari versions without durability options still support the transaction.
      try {
        transaction = database.transaction(stores, mode);
      } catch (fallbackError) {
        throw mapStorageError(fallbackError ?? error, operation);
      }
    }
    const completion = transactionCompletion(transaction);
    try {
      const result = await action(transaction);
      await completion;
      return result;
    } catch (error) {
      try {
        transaction.abort();
      } catch {
        // It may have already completed or aborted.
      }
      await completion.catch(() => undefined);
      if (isDomainError(error)) throw error;
      throw mapStorageError(error, operation);
    }
  }

  private initializeNotifications(): void {
    if (this.notificationsInitialized) return;
    this.notificationsInitialized = true;

    if (typeof globalThis.BroadcastChannel === "function") {
      try {
        this.broadcastChannel = new BroadcastChannel(CHANGE_CHANNEL);
        this.broadcastChannel.addEventListener("message", (event: MessageEvent<unknown>) => {
          const change = parseChangeEvent(event.data);
          if (change && change.origin !== this.origin) this.emit(change);
        });
      } catch {
        this.broadcastChannel = undefined;
      }
    }

    if (typeof globalThis.addEventListener === "function") {
      this.storageListener = (event: StorageEvent) => {
        if (event.key !== CHANGE_STORAGE_KEY || !event.newValue) return;
        try {
          const change = parseChangeEvent(JSON.parse(event.newValue) as unknown);
          if (change && change.origin !== this.origin) this.emit(change);
        } catch {
          // Ignore malformed notifications from unrelated scripts.
        }
      };
      globalThis.addEventListener("storage", this.storageListener as EventListener);
    }
  }

  private notify(
    type: LocalResumeChangeType,
    document: ResumeDocument | null,
    resumeId: string | null = document?.id ?? null,
  ): void {
    this.initializeNotifications();
    const change: LocalResumeChangeEvent = {
      type,
      resumeId,
      ...(document ? { revision: document.revision } : {}),
      timestamp: this.timestamp(),
      origin: this.origin,
    };
    this.emit(change);
    try {
      this.broadcastChannel?.postMessage(change);
    } catch {
      // The local notification still succeeds.
    }
    try {
      globalThis.localStorage?.setItem(CHANGE_STORAGE_KEY, JSON.stringify(change));
      globalThis.localStorage?.removeItem(CHANGE_STORAGE_KEY);
    } catch {
      // Storage events are only a fallback for browsers without BroadcastChannel.
    }
  }

  private emit(change: LocalResumeChangeEvent): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(change);
      } catch {
        // One subscriber must not break persistence or other subscribers.
      }
    }
  }
}

export function openLocalResumeDatabase(
  databaseName = LOCAL_RESUME_DATABASE_NAME,
): Promise<IDBDatabase> {
  if (typeof globalThis.indexedDB === "undefined") {
    return Promise.reject(new LocalResumeUnavailableError());
  }
  return new Promise<IDBDatabase>((resolve, reject) => {
    let settled = false;
    let request: IDBOpenDBRequest;
    try {
      request = globalThis.indexedDB.open(databaseName, LOCAL_RESUME_DATABASE_VERSION);
    } catch (error) {
      reject(mapStorageError(error, "open"));
      return;
    }

    request.onupgradeneeded = () => {
      const database = request.result;
      const transaction = request.transaction;
      if (!transaction) return;
      const documents = database.objectStoreNames.contains(DOCUMENT_STORE)
        ? transaction.objectStore(DOCUMENT_STORE)
        : database.createObjectStore(DOCUMENT_STORE, { keyPath: "id" });
      createIndexIfMissing(documents, "updatedAt", "updatedAt");
      createIndexIfMissing(documents, "createdAt", "createdAt");
      createIndexIfMissing(documents, "status", "status");
      createIndexIfMissing(documents, "title", "title");
      if (!database.objectStoreNames.contains(ASSET_STORE)) {
        database.createObjectStore(ASSET_STORE, { keyPath: "resumeId" });
      }
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(mapStorageError(request.error, "open"));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new LocalResumeBlockedError());
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
  });
}

export function listResumeDocuments(
  documents: ResumeDocument[],
  query: ResumeListQuery = {},
): ResumeListResult {
  const normalized = normalizeResumeListQuery(query);
  const search = normalized.query.toLocaleLowerCase("zh-CN");
  const filtered = documents.filter((document) => {
    if (normalized.status !== "all" && document.status !== normalized.status) return false;
    if (!search) return true;
    const fields = [
      document.title,
      document.content.profile.fullName,
      document.content.profile.targetRole,
    ];
    return fields.some((field) => field.toLocaleLowerCase("zh-CN").includes(search));
  });
  filtered.sort((left, right) => compareDocuments(left, right, normalized.sort));
  const total = filtered.length;
  const totalPages = Math.ceil(total / normalized.pageSize);
  const offset = (normalized.page - 1) * normalized.pageSize;
  return {
    items: filtered.slice(offset, offset + normalized.pageSize).map(toListItem),
    page: normalized.page,
    pageSize: normalized.pageSize,
    total,
    totalPages,
  };
}

export const listDocuments = listResumeDocuments;

export function summarizeResumeDocuments(
  documents: Iterable<ResumeDocument>,
): ResumeLibraryStats {
  const stats: ResumeLibraryStats = { total: 0, draft: 0, completed: 0, exported: 0 };
  for (const document of documents) {
    stats.total += 1;
    stats[document.status] += 1;
    stats.exported += document.exportCount;
  }
  return stats;
}

export const summarizeDocuments = summarizeResumeDocuments;

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+);base64,([a-z0-9+/=\r\n]+)$/i.exec(dataUrl);
  if (!match?.[1] || !match[2]) throw new LocalResumeDataError("头像 Data URL 无效");
  const type = match[1].toLowerCase();
  if (!ALLOWED_AVATAR_TYPES.has(type)) throw new LocalResumeDataError("不支持的头像格式");
  if (typeof globalThis.atob !== "function") throw new LocalResumeUnavailableError();
  try {
    const binary = globalThis.atob(match[2].replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const blob = new Blob([bytes], { type });
    validateAvatarBlob(blob);
    return blob;
  } catch (error) {
    if (isDomainError(error)) throw error;
    throw new LocalResumeDataError("头像 Data URL 无法解码", error);
  }
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  validateAvatarBlob(blob);
  if (typeof globalThis.btoa !== "function") throw new LocalResumeUnavailableError();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${blob.type};base64,${globalThis.btoa(binary)}`;
}

export function validateAvatarBlob(blob: Blob): void {
  if (!(blob instanceof Blob)) throw new LocalResumeDataError("头像必须是图片文件");
  if (!ALLOWED_AVATAR_TYPES.has(blob.type.toLowerCase())) {
    throw new LocalResumeDataError("头像仅支持 JPEG、PNG 或 WebP");
  }
  if (blob.size <= 0 || blob.size > MAX_AVATAR_BYTES) {
    throw new LocalResumeDataError("头像大小必须小于 2 MB");
  }
}

function createInputDocument(title: string | undefined, currentTime: Date): ResumeDocument {
  try {
    return createResumeDocument(title, currentTime);
  } catch (error) {
    throw new LocalResumeDataError("简历标题或初始数据无效", error);
  }
}

function normalizeInputDocument(value: unknown): ResumeDocument {
  try {
    return normalizeResumeDocument(value);
  } catch (error) {
    if (isDomainError(error)) throw error;
    throw new LocalResumeDataError("简历数据无效", error);
  }
}

function parseImportValue(value: unknown): ResumeImportEnvelope {
  try {
    return parseResumeImport(value);
  } catch (error) {
    if (isDomainError(error)) throw error;
    throw new LocalResumeDataError("导入的简历文件无效", error);
  }
}

function toListItem(document: ResumeDocument): ResumeListItem {
  return {
    id: document.id,
    title: document.title,
    status: document.status,
    revision: document.revision,
    hasAvatar: document.hasAvatar,
    profileAlignment: document.profileAlignment,
    exportCount: document.exportCount,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

function compareDocuments(
  left: ResumeDocument,
  right: ResumeDocument,
  sort: ResumeListSort,
): number {
  let result: number;
  switch (sort) {
    case "updated_asc":
      result = left.updatedAt.localeCompare(right.updatedAt);
      break;
    case "created_desc":
      result = right.createdAt.localeCompare(left.createdAt);
      break;
    case "created_asc":
      result = left.createdAt.localeCompare(right.createdAt);
      break;
    case "title_asc":
      result = left.title.localeCompare(right.title, "zh-CN");
      break;
    case "title_desc":
      result = right.title.localeCompare(left.title, "zh-CN");
      break;
    case "updated_desc":
    default:
      result = right.updatedAt.localeCompare(left.updatedAt);
      break;
  }
  return result || left.id.localeCompare(right.id);
}

function assertRevision(document: ResumeDocument, expectedRevision: number): void {
  validateExpectedRevision(expectedRevision);
  if (document.revision !== expectedRevision) {
    throw new LocalResumeConflictError(document.id, expectedRevision, document);
  }
}

function validateExpectedRevision(value: number): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new LocalResumeDataError("expectedRevision 必须是正整数");
  }
}

function validateResumeId(value: string): void {
  if (typeof value !== "string" || !value.trim()) {
    throw new LocalResumeDataError("简历 ID 不能为空");
  }
}

async function assertBelowLimit(store: IDBObjectStore): Promise<void> {
  if ((await requestResult(store.count())) >= LOCAL_RESUME_LIMIT) {
    throw new LocalResumeLimitError();
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionCompletion(transaction: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error ?? new DOMException("Transaction aborted", "AbortError"));
    transaction.onerror = () => {
      // The abort event carries the final error. Prevent an unhandled error here.
    };
  });
}

function createIndexIfMissing(
  store: IDBObjectStore,
  name: string,
  keyPath: string,
): void {
  if (!store.indexNames.contains(name)) store.createIndex(name, keyPath, { unique: false });
}

function mapStorageError(error: unknown, operation: string): LocalResumeStoreError {
  if (isDomainError(error)) return error;
  const name = error instanceof DOMException ? error.name : "";
  if (name === "QuotaExceededError") return new LocalResumeQuotaError(error);
  if (name === "SecurityError" || name === "InvalidStateError") {
    return new LocalResumeUnavailableError(error);
  }
  if (name === "VersionError" || name === "BlockedError") {
    return new LocalResumeBlockedError(error);
  }
  return new LocalResumeStorageError("设备本地存储操作失败", {
    cause: error,
    code: name === "AbortError" || name === "TransactionInactiveError" ? "transaction" : "unknown",
    operation,
  });
}

function isDomainError(error: unknown): error is LocalResumeStoreError {
  return error instanceof LocalResumeStoreError;
}

function createOriginId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function parseChangeEvent(value: unknown): LocalResumeChangeEvent | null {
  if (!value || typeof value !== "object") return null;
  const event = value as Partial<LocalResumeChangeEvent>;
  if (
    (event.type !== "created" &&
      event.type !== "updated" &&
      event.type !== "deleted" &&
      event.type !== "cleared") ||
    (event.resumeId !== null && typeof event.resumeId !== "string") ||
    typeof event.timestamp !== "string" ||
    !Number.isFinite(Date.parse(event.timestamp)) ||
    typeof event.origin !== "string" ||
    !event.origin
  ) {
    return null;
  }
  if (
    event.revision !== undefined &&
    (!Number.isInteger(event.revision) || event.revision < 1)
  ) {
    return null;
  }
  return event as LocalResumeChangeEvent;
}

export const localResumeStore = new LocalResumeStore();
export const localResumeService = localResumeStore;
