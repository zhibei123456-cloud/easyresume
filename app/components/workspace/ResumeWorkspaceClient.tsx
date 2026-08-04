"use client";

import {
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  cloneResumeDocument,
  createResumeDocument,
  parseResumeImport,
  type ResumeDocument,
  type ResumeStatus,
} from "../../lib/resume-model";
import styles from "./workspace.module.css";

export type WorkspaceMode = "local" | "cloud";
export type WorkspaceFilter = "all" | ResumeStatus;
export type WorkspaceSort = "updated" | "created" | "title" | "exports";

type MaybePromise<T> = T | Promise<T>;

export interface ResumeWorkspaceClientProps {
  mode: WorkspaceMode;
  initialResumes?: ResumeDocument[];
  maxResumes?: number;
  userName?: string;
  logoutHref?: string;
  loginHref?: string;
  homeHref?: string;
  onLogin?: () => void;
  onOpen?: (resume: ResumeDocument) => void;
  onCreate?: (title: string) => MaybePromise<ResumeDocument>;
  onDuplicate?: (resume: ResumeDocument) => MaybePromise<ResumeDocument>;
  onRename?: (
    resume: ResumeDocument,
    title: string,
  ) => MaybePromise<ResumeDocument | void>;
  onDelete?: (resume: ResumeDocument) => MaybePromise<boolean | void>;
  onStatusChange?: (
    resume: ResumeDocument,
    status: ResumeStatus,
  ) => MaybePromise<ResumeDocument | void>;
  onImportJSON?: (
    payload: unknown,
    fileName: string,
  ) => MaybePromise<ResumeDocument | ResumeDocument[]>;
}

type DialogState =
  | { kind: "create" }
  | { kind: "rename"; resume: ResumeDocument }
  | { kind: "delete"; resume: ResumeDocument }
  | null;

const EMPTY_RESUMES: ResumeDocument[] = [];
const PAGE_SIZES = [6, 12, 24] as const;
const PREVIEW_TONE_CLASSES = [
  styles.resumePreviewTone0,
  styles.resumePreviewTone1,
  styles.resumePreviewTone2,
  styles.resumePreviewTone3,
];

const SORT_LABELS: Record<WorkspaceSort, string> = {
  updated: "最近更新",
  created: "最近创建",
  title: "名称 A–Z",
  exports: "导出次数",
};

function formatDate(value: string | number | Date) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "时间未知";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function isResumeDocument(value: unknown): value is ResumeDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ResumeDocument>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    (candidate.status === "draft" || candidate.status === "completed") &&
    candidate.contentVersion === 3 &&
    typeof candidate.content === "object" &&
    candidate.content !== null &&
    typeof candidate.createdAt === "string" &&
    typeof candidate.updatedAt === "string"
  );
}

function importFallback(payload: unknown): ResumeDocument[] {
  const envelope = parseResumeImport(payload);
  const document = createResumeDocument(envelope.title);
  return [
    {
      ...document,
      profileAlignment: envelope.profileAlignment,
      content: envelope.content,
      hasAvatar: false,
    },
  ];
}

function duplicateFallback(source: ResumeDocument): ResumeDocument {
  const cloned = cloneResumeDocument(source);
  const suffix = " · 副本";
  const title = `${Array.from(source.title)
    .slice(0, 80 - Array.from(suffix).length)
    .join("")}${suffix}`;
  const fresh = createResumeDocument(title);
  return {
    ...cloned,
    id: fresh.id,
    title,
    status: "draft",
    revision: 1,
    exportCount: 0,
    createdAt: fresh.createdAt,
    updatedAt: fresh.updatedAt,
  };
}

function sortResumes(resumes: ResumeDocument[], sort: WorkspaceSort) {
  const sorted = [...resumes];
  sorted.sort((first, second) => {
    if (sort === "created") {
      return new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime();
    }
    if (sort === "title") {
      return first.title.localeCompare(second.title, "zh-CN", {
        numeric: true,
        sensitivity: "base",
      });
    }
    if (sort === "exports") {
      return second.exportCount - first.exportCount;
    }
    return new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime();
  });
  return sorted;
}

function documentTone(id: string) {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash % 4;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : "操作没有完成，请稍后再试。";
}

export function ResumeWorkspaceClient({
  mode,
  initialResumes = EMPTY_RESUMES,
  maxResumes = 20,
  userName,
  logoutHref,
  loginHref = "/signin-with-chatgpt?return_to=%2Fconsole",
  homeHref = "/",
  onLogin,
  onOpen,
  onCreate,
  onDuplicate,
  onRename,
  onDelete,
  onStatusChange,
  onImportJSON,
}: ResumeWorkspaceClientProps) {
  const [resumes, setResumes] = useState<ResumeDocument[]>(initialResumes);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<WorkspaceFilter>("all");
  const [sort, setSort] = useState<WorkspaceSort>("updated");
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(6);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [dialogTitle, setDialogTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const dialogInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
      if (event.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      const target =
        dialogInputRef.current ??
        dialogRef.current?.querySelector<HTMLElement>(
          "button:not([disabled]), input:not([disabled])",
        );
      target?.focus();
    }, 0);
    return () => {
      window.clearTimeout(focusTimer);
      previousFocus?.focus();
    };
  }, [dialog]);

  const counts = useMemo(() => {
    const drafts = resumes.filter((resume) => resume.status === "draft").length;
    const completed = resumes.length - drafts;
    const exports = resumes.reduce((total, resume) => total + resume.exportCount, 0);
    return { total: resumes.length, drafts, completed, exports };
  }, [resumes]);

  const filteredResumes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
    const matches = resumes.filter((resume) => {
      const matchesFilter = filter === "all" || resume.status === filter;
      const matchesQuery =
        !normalizedQuery ||
        resume.title.toLocaleLowerCase("zh-CN").includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
    return sortResumes(matches, sort);
  }, [filter, query, resumes, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredResumes.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleResumes = filteredResumes.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );
  const isAtLimit = resumes.length >= maxResumes;

  function announce(message: string) {
    setNotice("");
    window.setTimeout(() => setNotice(message), 0);
  }

  function openCreateDialog() {
    if (isAtLimit) {
      announce(`最多可保存 ${maxResumes} 份简历，请先删除不再需要的版本。`);
      return;
    }
    setDialogTitle("");
    setDialog({ kind: "create" });
  }

  function openRenameDialog(resume: ResumeDocument) {
    setDialogTitle(resume.title);
    setDialog({ kind: "rename", resume });
  }

  async function handleDialogSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = dialogTitle.trim();
    if (!dialog || dialog.kind === "delete" || !nextTitle) return;
    setBusy(true);
    try {
      if (dialog.kind === "create") {
        const created = onCreate
          ? await onCreate(nextTitle)
          : createResumeDocument(nextTitle);
        setResumes((current) => [created, ...current]);
        setDialog(null);
        announce(`已创建“${created.title}”。`);
        onOpen?.(created);
        return;
      }

      const updated = await onRename?.(dialog.resume, nextTitle);
      const nextResume = updated ?? {
        ...dialog.resume,
        title: nextTitle,
        updatedAt: new Date().toISOString(),
      };
      setResumes((current) =>
        current.map((resume) => (resume.id === dialog.resume.id ? nextResume : resume)),
      );
      setDialog(null);
      announce("简历名称已更新。");
    } catch (error) {
      announce(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!dialog || dialog.kind !== "delete") return;
    setBusy(true);
    try {
      const result = await onDelete?.(dialog.resume);
      if (result === false) return;
      setResumes((current) => current.filter((resume) => resume.id !== dialog.resume.id));
      setDialog(null);
      announce(`已删除“${dialog.resume.title}”。`);
    } catch (error) {
      announce(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicate(resume: ResumeDocument) {
    if (isAtLimit) {
      announce(`最多可保存 ${maxResumes} 份简历，请先整理现有版本。`);
      return;
    }
    setBusyId(resume.id);
    try {
      const duplicated = onDuplicate
        ? await onDuplicate(resume)
        : duplicateFallback(resume);
      setResumes((current) => [duplicated, ...current]);
      announce(`已创建“${duplicated.title}”。`);
    } catch (error) {
      announce(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(resume: ResumeDocument) {
    const nextStatus: ResumeStatus = resume.status === "draft" ? "completed" : "draft";
    setBusyId(resume.id);
    try {
      const updated = await onStatusChange?.(resume, nextStatus);
      const nextResume = updated ?? {
        ...resume,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };
      setResumes((current) =>
        current.map((item) => (item.id === resume.id ? nextResume : item)),
      );
      announce(nextStatus === "completed" ? "已标记为完成。" : "已移回草稿。" );
    } catch (error) {
      announce(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      announce("文件超过 5 MB，请检查是否选择了正确的简历备份。");
      return;
    }
    if (isAtLimit) {
      announce(`当前已达到 ${maxResumes} 份上限。`);
      return;
    }
    setBusy(true);
    try {
      const payload = JSON.parse(await file.text()) as unknown;
      const imported = onImportJSON
        ? await onImportJSON(payload, file.name)
        : importFallback(payload);
      const documents = (Array.isArray(imported) ? imported : [imported]).filter(
        isResumeDocument,
      );
      if (!documents.length) {
        throw new Error("没有识别到可导入的 v3 简历数据。");
      }
      const capacity = maxResumes - resumes.length;
      const accepted = documents.slice(0, capacity);
      setResumes((current) => [...accepted, ...current]);
      announce(
        accepted.length < documents.length
          ? `已导入 ${accepted.length} 份，其余因达到上限未加入。`
          : `已导入 ${accepted.length} 份简历。`,
      );
    } catch (error) {
      announce(error instanceof SyntaxError ? "JSON 文件格式不正确。" : getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && query) {
      event.preventDefault();
      setQuery("");
      setPage(1);
    }
  }

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), a[href], select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={styles.workspaceRoot}>
      <header className={styles.workspaceHeader}>
        <a className={styles.brand} href={homeHref} aria-label="简页首页">
          <span className={styles.brandMark} aria-hidden="true">
            简
          </span>
          <span>简页</span>
        </a>

        <div className={styles.headerActions}>
          <span className={mode === "local" ? styles.localBadge : styles.cloudBadge}>
            <i aria-hidden="true" />
            {mode === "local" ? "本地模式" : "云端同步"}
          </span>
          {userName ? (
            <>
              <span className={styles.userChip} aria-label={`当前用户：${userName}`} title={userName}>
                {userName.slice(0, 1).toUpperCase()}
              </span>
              {logoutHref ? (
                <a className={styles.headerLogin} href={logoutHref}>退出</a>
              ) : null}
            </>
          ) : mode === "local" ? null : onLogin ? (
            <button className={styles.headerLogin} type="button" onClick={onLogin}>
              登录
            </button>
          ) : (
            <a className={styles.headerLogin} href={loginHref}>
              登录
            </a>
          )}
        </div>
      </header>

      <main className={styles.workspaceMain}>
        <section className={styles.workspaceWelcome} aria-labelledby="workspace-title">
          <div>
            <p className={styles.workspaceKicker}>RESUME WORKSPACE</p>
            <h1 id="workspace-title">我的简历</h1>
            <p>为不同机会准备独立版本，从这里继续你的下一份简历。</p>
          </div>
          <button
            className={styles.createButton}
            type="button"
            onClick={openCreateDialog}
            disabled={isAtLimit || busy}
            aria-describedby={isAtLimit ? "resume-limit-note" : undefined}
          >
            <span aria-hidden="true">＋</span> 新建简历
          </button>
        </section>

        <section
          className={mode === "local" ? styles.modeBannerLocal : styles.modeBannerCloud}
          aria-label={mode === "local" ? "本地存储说明" : "云端同步说明"}
        >
          <span className={styles.bannerSymbol} aria-hidden="true">
            {mode === "local" ? "⌂" : "↻"}
          </span>
          <div>
            <strong>{mode === "local" ? "内容只保存在当前设备" : "你的修改将自动同步"}</strong>
            <p>
              {mode === "local"
                ? "关闭页面也不会丢失。建议定期导出 JSON 备份；清理浏览器数据会同时删除本地简历。"
                : "登录后可在不同设备继续编辑，保存状态会在工作台自动更新。"}
            </p>
          </div>
        </section>

        <section className={styles.statsGrid} aria-label="简历统计">
          <article>
            <span>全部简历</span>
            <strong>{counts.total}</strong>
            <small>最多 {maxResumes} 份</small>
          </article>
          <article>
            <span>草稿</span>
            <strong>{counts.drafts}</strong>
            <small>继续完善内容</small>
          </article>
          <article>
            <span>已完成</span>
            <strong>{counts.completed}</strong>
            <small>可以开始投递</small>
          </article>
          <article>
            <span>累计导出</span>
            <strong>{counts.exports}</strong>
            <small>PDF / 打印</small>
          </article>
        </section>

        <section className={styles.librarySection} aria-labelledby="library-title">
          <div className={styles.libraryHeading}>
            <div>
              <h2 id="library-title">简历库</h2>
              <p id="resume-limit-note">
                已保存 {resumes.length} / {maxResumes} 份
              </p>
            </div>
            <div className={styles.libraryButtons}>
              <input
                ref={importRef}
                className={styles.srOnly}
                type="file"
                accept=".json,application/json"
                onChange={handleImport}
                aria-label="选择要导入的 JSON 文件"
              />
              <button
                className={styles.importButton}
                type="button"
                onClick={() => importRef.current?.click()}
                disabled={busy || isAtLimit}
              >
                <span aria-hidden="true">⇧</span> 导入 JSON
              </button>
            </div>
          </div>

          <div className={styles.workspaceToolbar}>
            <label className={styles.searchBox}>
              <span className={styles.srOnly}>搜索简历</span>
              <span aria-hidden="true">⌕</span>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="搜索简历名称"
              />
              <kbd>Ctrl/⌘ K</kbd>
            </label>

            <div className={styles.filterTabs} aria-label="筛选简历状态">
              {(
                [
                  ["all", "全部"],
                  ["draft", "草稿"],
                  ["completed", "已完成"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={filter === value ? styles.activeFilter : undefined}
                  onClick={() => {
                    setFilter(value);
                    setPage(1);
                  }}
                  aria-pressed={filter === value}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className={styles.sortSelect}>
              <span>排序</span>
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as WorkspaceSort);
                  setPage(1);
                }}
              >
                {(Object.entries(SORT_LABELS) as [WorkspaceSort, string][]).map(
                  ([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </label>
          </div>

          {visibleResumes.length ? (
            <div className={styles.resumeGrid}>
              {visibleResumes.map((resume) => {
                const tone = documentTone(resume.id);
                const isItemBusy = busyId === resume.id;
                return (
                  <article className={styles.resumeCard} key={resume.id} aria-busy={isItemBusy}>
                    <button
                      className={`${styles.resumePreview} ${PREVIEW_TONE_CLASSES[tone]}`}
                      type="button"
                      onClick={() => onOpen?.(resume)}
                      aria-label={`打开“${resume.title}”`}
                    >
                      <span className={styles.paperMini} aria-hidden="true">
                        <i />
                        <b />
                        <em />
                        <em />
                        <strong />
                        <em />
                        <em />
                      </span>
                      <span className={styles.previewOpen}>打开编辑</span>
                    </button>

                    <div className={styles.resumeCardBody}>
                      <div className={styles.cardMetaLine}>
                        <button
                          className={
                            resume.status === "completed"
                              ? styles.completedStatus
                              : styles.draftStatus
                          }
                          type="button"
                          onClick={() => void handleStatusChange(resume)}
                          disabled={isItemBusy}
                          aria-label={
                            resume.status === "completed"
                              ? "标记为草稿"
                              : "标记为已完成"
                          }
                        >
                          <i aria-hidden="true" />
                          {resume.status === "completed" ? "已完成" : "草稿"}
                        </button>
                        <span>导出 {resume.exportCount} 次</span>
                      </div>
                      <h3 title={resume.title}>{resume.title}</h3>
                      <p>更新于 {formatDate(resume.updatedAt)}</p>
                      <div className={styles.cardActions}>
                        <button
                          className={styles.openButton}
                          type="button"
                          onClick={() => onOpen?.(resume)}
                        >
                          继续编辑
                        </button>
                        <details className={styles.cardMenu}>
                          <summary aria-label={`更多操作：${resume.title}`}>•••</summary>
                          <div>
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(resume)}
                              disabled={isItemBusy || isAtLimit}
                            >
                              复制一份
                            </button>
                            <button type="button" onClick={() => openRenameDialog(resume)}>
                              重命名
                            </button>
                            <button
                              className={styles.dangerMenuItem}
                              type="button"
                              onClick={() => setDialog({ kind: "delete", resume })}
                            >
                              删除
                            </button>
                          </div>
                        </details>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div aria-hidden="true">
                <span />
                <i />
                <i />
                <i />
              </div>
              <h3>{resumes.length ? "没有找到匹配的简历" : "从第一份简历开始"}</h3>
              <p>
                {resumes.length
                  ? "换个关键词，或调整状态筛选后再看看。"
                  : "创建一份空白简历，或从已有 JSON 备份导入。"}
              </p>
              {resumes.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                    setPage(1);
                  }}
                >
                  清除筛选
                </button>
              ) : (
                <button type="button" onClick={openCreateDialog}>
                  新建简历
                </button>
              )}
            </div>
          )}

          {filteredResumes.length > 0 && (
            <div className={styles.pagination}>
              <p>
                显示 {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredResumes.length)}，共 {filteredResumes.length} 份
              </p>
              <nav aria-label="简历分页">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={safePage === 1}
                  aria-label="上一页"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      type="button"
                      key={pageNumber}
                      className={safePage === pageNumber ? styles.activePage : undefined}
                      onClick={() => setPage(pageNumber)}
                      aria-current={safePage === pageNumber ? "page" : undefined}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={safePage === totalPages}
                  aria-label="下一页"
                >
                  ›
                </button>
              </nav>
              <label>
                每页
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(
                      Number(event.target.value) as (typeof PAGE_SIZES)[number],
                    );
                    setPage(1);
                  }}
                >
                  {PAGE_SIZES.map((size) => (
                    <option value={size} key={size}>
                      {size} 份
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </section>
      </main>

      <div className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {notice}
      </div>
      {notice && (
        <button
          className={styles.toast}
          type="button"
          onClick={() => setNotice("")}
          aria-label={`${notice}，关闭提示`}
        >
          <span aria-hidden="true">✓</span> {notice}
        </button>
      )}

      {dialog && (
        <div
          className={styles.dialogBackdrop}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setDialog(null);
          }}
        >
          <section
            ref={dialogRef}
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onKeyDown={handleDialogKeyDown}
          >
            <button
              className={styles.dialogClose}
              type="button"
              onClick={() => setDialog(null)}
              disabled={busy}
              aria-label="关闭"
            >
              ×
            </button>
            {dialog.kind === "delete" ? (
              <>
                <span className={styles.dialogIconDanger} aria-hidden="true">
                  !
                </span>
                <h2 id={titleId}>删除这份简历？</h2>
                <p id={descriptionId}>
                  “{dialog.resume.title}”删除后无法恢复。建议确认已有 JSON 备份。
                </p>
                <div className={styles.dialogActions}>
                  <button type="button" onClick={() => setDialog(null)} disabled={busy}>
                    取消
                  </button>
                  <button
                    className={styles.dangerButton}
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={busy}
                  >
                    {busy ? "正在删除…" : "确认删除"}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleDialogSubmit}>
                <span className={styles.dialogIcon} aria-hidden="true">
                  {dialog.kind === "create" ? "+" : "Aa"}
                </span>
                <h2 id={titleId}>{dialog.kind === "create" ? "新建简历" : "重命名简历"}</h2>
                <p id={descriptionId}>
                  {dialog.kind === "create"
                    ? "先给这个版本一个容易辨认的名称，之后随时可以修改。"
                    : "用岗位、公司或语言标记版本，会更容易找到。"}
                </p>
                <label className={styles.dialogField}>
                  简历名称
                  <input
                    ref={dialogInputRef}
                    value={dialogTitle}
                    onChange={(event) => setDialogTitle(event.target.value)}
                    maxLength={60}
                    placeholder="例如：产品经理 · 中文版"
                    required
                  />
                  <span>{dialogTitle.length} / 60</span>
                </label>
                <div className={styles.dialogActions}>
                  <button type="button" onClick={() => setDialog(null)} disabled={busy}>
                    取消
                  </button>
                  <button
                    className={styles.confirmButton}
                    type="submit"
                    disabled={busy || !dialogTitle.trim()}
                  >
                    {busy
                      ? "正在保存…"
                      : dialog.kind === "create"
                        ? "创建并编辑"
                        : "保存名称"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default ResumeWorkspaceClient;
