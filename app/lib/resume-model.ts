/**
 * Canonical, dependency-free resume domain model.
 *
 * The persisted content shape intentionally follows the v3 document format.
 * Runtime-only UI state does not belong in this file.
 */

export const RESUME_CONTENT_VERSION = 3 as const;
export const RESUME_TITLE_MAX_LENGTH = 80;
export const RESUME_TEXT_MAX_LENGTH = 10_000;
export const RESUME_SECTION_MAX_COUNT = 64;
export const RESUME_ITEM_MAX_COUNT = 100;

export type ProfileAlignment = "left" | "center" | "right";
export type LegacyTemplateId = "modern-editorial" | "classic-professional";
export type ResumeStatus = "draft" | "completed";
export type ResumeSectionType =
  | "summary"
  | "work"
  | "education"
  | "project"
  | "skills"
  | "awards"
  | "custom";
export type SectionType = ResumeSectionType;
export type ResumeFontFamily = "source-han-sans" | "source-han-serif";
export type PresetAccentColor =
  | "plum"
  | "navy"
  | "teal"
  | "rust"
  | "charcoal"
  | "black";
export type AccentColor = PresetAccentColor | `#${string}`;

export type ContactLink = {
  id: string;
  label: string;
  url: string;
};

export type ResumeProfile = {
  fullName: string;
  targetRole: string;
  phone: string;
  email: string;
  location: string;
  links: ContactLink[];
};

export type ResumeItemBase = {
  id: string;
  spacingBeforePx?: number;
};
export type BaseItem = ResumeItemBase;

export type WorkItem = ResumeItemBase & {
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

export type EducationItem = ResumeItemBase & {
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type ProjectItem = ResumeItemBase & {
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

export type AwardItem = ResumeItemBase & {
  title: string;
  issuer: string;
  date: string;
  description: string;
};

export type CustomItem = ResumeItemBase & {
  title: string;
  subtitle: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

export type ResumeSectionBase<T extends ResumeSectionType> = {
  id: string;
  type: T;
  title: string;
  enabled: boolean;
  spacingBeforePx?: number;
};

export type SummarySection = ResumeSectionBase<"summary"> & { text: string };
export type WorkSection = ResumeSectionBase<"work"> & { items: WorkItem[] };
export type EducationSection = ResumeSectionBase<"education"> & {
  items: EducationItem[];
};
export type ProjectSection = ResumeSectionBase<"project"> & {
  items: ProjectItem[];
};
export type SkillsSection = ResumeSectionBase<"skills"> & {
  description: string;
};
export type AwardsSection = ResumeSectionBase<"awards"> & {
  items: AwardItem[];
};
export type CustomSection = ResumeSectionBase<"custom"> & {
  items: CustomItem[];
};

export type ResumeSection =
  | SummarySection
  | WorkSection
  | EducationSection
  | ProjectSection
  | SkillsSection
  | AwardsSection
  | CustomSection;

export type ResumeSectionItem =
  | WorkItem
  | EducationItem
  | ProjectItem
  | AwardItem
  | CustomItem;

export type ResumeFormatting = {
  nameFontSizePx: number;
  sectionTitleFontSizePx: number;
  entryTitleFontSizePx: number;
  bodyFontSizePx: number;
  lineHeightRatio: number;
  pageMarginPx: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  sectionGapPx: number;
  entryGapPx: number;
  fontFamily: ResumeFontFamily;
  accentColor: AccentColor;
};

export type ResumeContentV3 = {
  profile: ResumeProfile;
  sections: ResumeSection[];
  formatting: ResumeFormatting;
};

export type ResumeDocument = {
  id: string;
  title: string;
  status: ResumeStatus;
  revision: number;
  hasAvatar: boolean;
  /** Runtime preview or cloud endpoint. Device-local persistence keeps the Blob separately. */
  avatarDataUrl?: string | null;
  profileAlignment: ProfileAlignment;
  exportCount: number;
  contentVersion: typeof RESUME_CONTENT_VERSION;
  content: ResumeContentV3;
  createdAt: string;
  updatedAt: string;
};

/** Portable JSON representation. Avatar data is optional and kept out of the document record. */
export type ResumeImportEnvelope = {
  version: typeof RESUME_CONTENT_VERSION;
  title: string;
  profileAlignment: ProfileAlignment;
  content: ResumeContentV3;
  avatar?: string | null;
};

export type ResumeExportEnvelope = ResumeImportEnvelope;

export type SaveStatus =
  | "idle"
  | "dirty"
  | "saving"
  | "saved"
  | "failed"
  | "conflict";

export type ResumeListSort =
  | "updated_desc"
  | "updated_asc"
  | "created_desc"
  | "created_asc"
  | "title_asc"
  | "title_desc";

export type ResumeListPageSize = 6 | 12 | 24;

export type ResumeListQuery = {
  page?: number;
  pageSize?: ResumeListPageSize;
  query?: string;
  sort?: ResumeListSort;
  status?: ResumeStatus | "all";
};

export type ResumeListItem = Pick<
  ResumeDocument,
  | "createdAt"
  | "exportCount"
  | "hasAvatar"
  | "id"
  | "profileAlignment"
  | "revision"
  | "status"
  | "title"
  | "updatedAt"
>;

export type ResumeListResult = {
  items: ResumeListItem[];
  page: number;
  pageSize: ResumeListPageSize;
  total: number;
  totalPages: number;
};

export type ResumeLibraryStats = {
  total: number;
  draft: number;
  completed: number;
  exported: number;
};

// Compatibility aliases used by the workspace and editor layers.
export type LocalResumePageSize = ResumeListPageSize;
export type LocalResumeSort = ResumeListSort;
export type LocalResumeListQuery = ResumeListQuery;
export type LocalResumeSummary = ResumeListItem;
export type LocalResumeListPayload = ResumeListResult;
export type LocalResumeStats = ResumeLibraryStats;

export const BUILTIN_SECTION_TITLES: Record<
  Exclude<ResumeSectionType, "custom">,
  string
> = {
  summary: "个人简介",
  work: "工作经历",
  education: "教育背景",
  project: "项目经历",
  skills: "专业技能",
  awards: "奖项荣誉",
};

export const BUILTIN_TITLES = BUILTIN_SECTION_TITLES;

export const ACCENT_COLORS: Record<PresetAccentColor, string> = {
  plum: "#850477",
  navy: "#1f3a5f",
  teal: "#147d73",
  rust: "#a3482b",
  charcoal: "#374151",
  black: "#000000",
};

export class ResumeValidationError extends Error {
  readonly code = "invalid_resume" as const;
  readonly path: string;

  constructor(message: string, path = "resume") {
    super(message);
    this.name = "ResumeValidationError";
    this.path = path;
  }
}

export function createDefaultResumeFormatting(): ResumeFormatting {
  return {
    nameFontSizePx: 20,
    sectionTitleFontSizePx: 16,
    entryTitleFontSizePx: 14,
    bodyFontSizePx: 14,
    lineHeightRatio: 1.5,
    pageMarginPx: { top: 33, right: 33, bottom: 33, left: 33 },
    sectionGapPx: 8,
    entryGapPx: 14,
    fontFamily: "source-han-sans",
    accentColor: "plum",
  };
}

export const createDefaultFormatting = createDefaultResumeFormatting;

export function createDefaultResumeContent(): ResumeContentV3 {
  return {
    profile: {
      fullName: "",
      targetRole: "",
      phone: "",
      email: "",
      location: "",
      links: [],
    },
    sections: [
      {
        id: "summary",
        type: "summary",
        title: BUILTIN_SECTION_TITLES.summary,
        enabled: true,
        text: "",
      },
      {
        id: "work",
        type: "work",
        title: BUILTIN_SECTION_TITLES.work,
        enabled: true,
        items: [],
      },
      {
        id: "education",
        type: "education",
        title: BUILTIN_SECTION_TITLES.education,
        enabled: true,
        items: [],
      },
      {
        id: "project",
        type: "project",
        title: BUILTIN_SECTION_TITLES.project,
        enabled: true,
        items: [],
      },
      {
        id: "skills",
        type: "skills",
        title: BUILTIN_SECTION_TITLES.skills,
        enabled: true,
        description: "",
      },
      {
        id: "awards",
        type: "awards",
        title: BUILTIN_SECTION_TITLES.awards,
        enabled: false,
        items: [],
      },
    ],
    formatting: createDefaultResumeFormatting(),
  };
}

export const createDefaultContent = createDefaultResumeContent;

export function createResumeDocument(
  title = "未命名简历",
  currentTime: Date = new Date(),
  id = createResumeId(),
): ResumeDocument {
  const normalizedTitle = normalizeTitle(title, "title");
  const timestamp = normalizeDate(currentTime, "currentTime");
  return {
    id: normalizeRequiredString(id, "id", 200),
    title: normalizedTitle,
    status: "draft",
    revision: 1,
    hasAvatar: false,
    avatarDataUrl: null,
    profileAlignment: "left",
    exportCount: 0,
    contentVersion: RESUME_CONTENT_VERSION,
    content: createDefaultResumeContent(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function cloneResumeDocument(document: ResumeDocument): ResumeDocument {
  return cloneValue(document);
}

export function cloneResumeContent(content: ResumeContentV3): ResumeContentV3 {
  return cloneValue(content);
}

export function createResumeId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  if (cryptoApi?.getRandomValues) {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
      .slice(6, 8)
      .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
  }
  return `resume-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function createResumeSectionItem(
  type: Exclude<ResumeSectionType, "summary" | "skills">,
): ResumeSectionItem {
  const id = createResumeId();
  switch (type) {
    case "work":
      return {
        id,
        company: "",
        role: "",
        location: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
        description: "",
      };
    case "education":
      return {
        id,
        school: "",
        major: "",
        degree: "",
        startDate: "",
        endDate: "",
        description: "",
      };
    case "project":
      return {
        id,
        name: "",
        role: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
        description: "",
      };
    case "awards":
      return { id, title: "", issuer: "", date: "", description: "" };
    case "custom":
      return {
        id,
        title: "",
        subtitle: "",
        location: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
        description: "",
      };
  }
}

export const createSectionItem = createResumeSectionItem;

export function createCustomResumeSection(title = "自定义板块"): CustomSection {
  return {
    id: createResumeId(),
    type: "custom",
    title: normalizeSectionTitle(title, "title"),
    enabled: true,
    items: [createResumeSectionItem("custom") as CustomItem],
  };
}

export const createCustomSection = createCustomResumeSection;

export function normalizeProfileAlignment(value: unknown): ProfileAlignment {
  if (value === "classic-professional") return "center";
  if (value === "modern-editorial" || value == null) return "left";
  if (value === "left" || value === "center" || value === "right") return value;
  throw new ResumeValidationError("不支持的个人信息对齐方式", "profileAlignment");
}

export function legacyTemplateIdForAlignment(
  alignment: ProfileAlignment,
): LegacyTemplateId | null {
  if (alignment === "left") return "modern-editorial";
  if (alignment === "center") return "classic-professional";
  return null;
}

export function normalizeResumeContent(
  value: unknown,
  sourceVersion: 2 | 3 = 3,
): ResumeContentV3 {
  const content = expectRecord(value, "content");
  const profileValue = expectRecord(content.profile, "content.profile");
  const linksValue = expectArray(profileValue.links, "content.profile.links", 20);
  const profile: ResumeProfile = {
    fullName: normalizeText(profileValue.fullName, "content.profile.fullName"),
    targetRole: normalizeText(profileValue.targetRole, "content.profile.targetRole"),
    phone: normalizeText(profileValue.phone, "content.profile.phone"),
    email: normalizeText(profileValue.email, "content.profile.email"),
    location: normalizeText(profileValue.location, "content.profile.location"),
    links: linksValue.map((item, index) => {
      const link = expectRecord(item, `content.profile.links[${index}]`);
      return {
        id: normalizeRequiredString(link.id, `content.profile.links[${index}].id`, 200),
        label: normalizeText(link.label, `content.profile.links[${index}].label`),
        url: normalizeText(link.url, `content.profile.links[${index}].url`),
      };
    }),
  };

  ensureUniqueIds(profile.links, "content.profile.links");

  const sectionsValue = expectArray(
    content.sections,
    "content.sections",
    RESUME_SECTION_MAX_COUNT,
  );
  const sections = sectionsValue.map((section, index) =>
    normalizeSection(section, index, sourceVersion),
  );
  ensureUniqueIds(sections, "content.sections");

  const builtinTypes = new Set<ResumeSectionType>();
  for (const section of sections) {
    if (section.type === "custom") continue;
    if (builtinTypes.has(section.type)) {
      throw new ResumeValidationError("内置板块不能重复", "content.sections");
    }
    builtinTypes.add(section.type);
  }

  const formattingValue = expectRecord(content.formatting, "content.formatting");
  const defaults = createDefaultResumeFormatting();
  const pageMargins = expectRecord(
    formattingValue.pageMarginPx,
    "content.formatting.pageMarginPx",
  );
  const fontFamily = formattingValue.fontFamily ?? defaults.fontFamily;
  if (fontFamily !== "source-han-sans" && fontFamily !== "source-han-serif") {
    throw new ResumeValidationError("不支持的字体", "content.formatting.fontFamily");
  }
  const accentColor = normalizeAccentColor(
    formattingValue.accentColor ?? defaults.accentColor,
    "content.formatting.accentColor",
  );
  const bodyFontSizePx = normalizeNumber(
    formattingValue.bodyFontSizePx ?? defaults.bodyFontSizePx,
    "content.formatting.bodyFontSizePx",
    8,
    24,
    true,
  );

  return {
    profile,
    sections,
    formatting: {
      nameFontSizePx: normalizeNumber(
        formattingValue.nameFontSizePx ?? defaults.nameFontSizePx,
        "content.formatting.nameFontSizePx",
        12,
        48,
        true,
      ),
      sectionTitleFontSizePx: normalizeNumber(
        formattingValue.sectionTitleFontSizePx ?? defaults.sectionTitleFontSizePx,
        "content.formatting.sectionTitleFontSizePx",
        10,
        32,
        true,
      ),
      entryTitleFontSizePx: normalizeNumber(
        formattingValue.entryTitleFontSizePx ?? defaults.entryTitleFontSizePx,
        "content.formatting.entryTitleFontSizePx",
        8,
        28,
        true,
      ),
      bodyFontSizePx,
      lineHeightRatio: normalizeNumber(
        formattingValue.lineHeightRatio ?? defaults.lineHeightRatio,
        "content.formatting.lineHeightRatio",
        1,
        2.5,
      ),
      pageMarginPx: {
        top: normalizeNumber(
          pageMargins.top ?? defaults.pageMarginPx.top,
          "content.formatting.pageMarginPx.top",
          0,
          160,
          true,
        ),
        right: normalizeNumber(
          pageMargins.right ?? defaults.pageMarginPx.right,
          "content.formatting.pageMarginPx.right",
          0,
          160,
          true,
        ),
        bottom: normalizeNumber(
          pageMargins.bottom ?? defaults.pageMarginPx.bottom,
          "content.formatting.pageMarginPx.bottom",
          0,
          160,
          true,
        ),
        left: normalizeNumber(
          pageMargins.left ?? defaults.pageMarginPx.left,
          "content.formatting.pageMarginPx.left",
          0,
          160,
          true,
        ),
      },
      sectionGapPx: normalizeNumber(
        formattingValue.sectionGapPx ?? defaults.sectionGapPx,
        "content.formatting.sectionGapPx",
        0,
        64,
        true,
      ),
      entryGapPx: normalizeNumber(
        formattingValue.entryGapPx ??
          (sourceVersion === 2 ? bodyFontSizePx : defaults.entryGapPx),
        "content.formatting.entryGapPx",
        0,
        64,
        true,
      ),
      fontFamily,
      accentColor,
    },
  };
}

export const parseResumeContent = normalizeResumeContent;

export function normalizeResumeDocument(value: unknown): ResumeDocument {
  const document = expectRecord(value, "resume");
  if (document.contentVersion !== 2 && document.contentVersion !== 3) {
    throw new ResumeValidationError("仅支持 v2 或 v3 简历内容", "resume.contentVersion");
  }
  const contentVersion = document.contentVersion;
  const statusValue = document.status ?? "draft";
  if (statusValue !== "draft" && statusValue !== "completed") {
    throw new ResumeValidationError("不支持的简历状态", "resume.status");
  }
  const createdAt = normalizeTimestamp(document.createdAt, "resume.createdAt");
  const updatedAt = normalizeTimestamp(document.updatedAt, "resume.updatedAt");
  if (Date.parse(updatedAt) < Date.parse(createdAt)) {
    throw new ResumeValidationError("更新时间不能早于创建时间", "resume.updatedAt");
  }
  return {
    id: normalizeRequiredString(document.id, "resume.id", 200),
    title: normalizeTitle(document.title, "resume.title"),
    status: statusValue,
    revision: normalizeNumber(document.revision, "resume.revision", 1, 2_147_483_647, true),
    hasAvatar: normalizeBoolean(document.hasAvatar ?? false, "resume.hasAvatar"),
    avatarDataUrl: normalizeOptionalAvatarReference(
      document.avatarDataUrl,
      "resume.avatarDataUrl",
    ),
    profileAlignment: normalizeProfileAlignment(
      document.profileAlignment ?? document.templateId,
    ),
    exportCount: normalizeNumber(
      document.exportCount ?? 0,
      "resume.exportCount",
      0,
      2_147_483_647,
      true,
    ),
    contentVersion: RESUME_CONTENT_VERSION,
    content: normalizeResumeContent(document.content, contentVersion),
    createdAt,
    updatedAt,
  };
}

export const validateResumeDocument = normalizeResumeDocument;

/**
 * Parse a v2/v3 portable envelope, a JSON string, or a full stored document.
 * A v2 envelope is migrated to v3 by adding entryGapPx and alignment.
 */
export function parseResumeImport(value: unknown): ResumeImportEnvelope {
  const parsedValue = parseJsonValue(value);
  const wrapped = expectRecord(parsedValue, "import");

  // Some backup tools wrap the document in a `document` property.
  if (wrapped.document !== undefined) {
    const normalizedDocument = normalizeResumeDocument(wrapped.document);
    return {
      version: RESUME_CONTENT_VERSION,
      title: normalizedDocument.title,
      profileAlignment: normalizedDocument.profileAlignment,
      content: normalizedDocument.content,
      avatar: normalizeOptionalAvatar(wrapped.avatar, "import.avatar"),
    };
  }

  // A complete ResumeDocument is also accepted as an import source.
  if (wrapped.contentVersion !== undefined || wrapped.id !== undefined) {
    const normalizedDocument = normalizeResumeDocument(wrapped);
    return {
      version: RESUME_CONTENT_VERSION,
      title: normalizedDocument.title,
      profileAlignment: normalizedDocument.profileAlignment,
      content: normalizedDocument.content,
      avatar: normalizeOptionalAvatar(wrapped.avatar, "import.avatar"),
    };
  }

  const version = wrapped.version;
  if (version !== 2 && version !== 3) {
    throw new ResumeValidationError("仅支持 v2 或 v3 简历文件", "import.version");
  }
  return {
    version: RESUME_CONTENT_VERSION,
    title: normalizeTitle(wrapped.title, "import.title"),
    profileAlignment: normalizeProfileAlignment(
      wrapped.profileAlignment ?? wrapped.templateId,
    ),
    content: normalizeResumeContent(wrapped.content, version),
    avatar: normalizeOptionalAvatar(wrapped.avatar, "import.avatar"),
  };
}

export const normalizeResumeImport = parseResumeImport;

export function createResumeExport(
  document: ResumeDocument,
  avatar: string | null = null,
): ResumeExportEnvelope {
  const normalized = normalizeResumeDocument(document);
  return {
    version: RESUME_CONTENT_VERSION,
    title: normalized.title,
    profileAlignment: normalized.profileAlignment,
    content: normalized.content,
    avatar: normalizeOptionalAvatar(avatar, "avatar"),
  };
}

export function serializeResumeExport(
  envelope: ResumeExportEnvelope,
  pretty = true,
): string {
  return JSON.stringify(parseResumeImport(envelope), null, pretty ? 2 : undefined);
}

export function resolveAccentColor(color: AccentColor): string {
  return color.startsWith("#") ? color : ACCENT_COLORS[color as PresetAccentColor];
}

export function getResumeCompletionIssues(content: ResumeContentV3): string[] {
  return content.profile.fullName.trim() ? [] : ["请填写姓名"];
}

export const completionIssues = getResumeCompletionIssues;

export function moveById<T extends { id: string }>(
  items: readonly T[],
  activeId: string,
  overId: string,
): T[] {
  const from = items.findIndex((item) => item.id === activeId);
  const to = items.findIndex((item) => item.id === overId);
  if (from < 0 || to < 0 || from === to) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (!moved) return next;
  next.splice(to, 0, moved);
  return next;
}

export function copyResumeTitle(title: string): string {
  const suffix = " - 副本";
  const available = RESUME_TITLE_MAX_LENGTH - Array.from(suffix).length;
  return `${Array.from(title.trim()).slice(0, available).join("")}${suffix}`;
}

function normalizeSection(
  value: unknown,
  index: number,
  sourceVersion: 2 | 3,
): ResumeSection {
  const path = `content.sections[${index}]`;
  const section = expectRecord(value, path);
  const type = section.type;
  if (!isSectionType(type)) {
    throw new ResumeValidationError("不支持的板块类型", `${path}.type`);
  }
  const base = {
    id:
      type === "custom"
        ? normalizeRequiredString(section.id, `${path}.id`, 200)
        : type,
    type,
    title: normalizeSectionTitle(section.title, `${path}.title`),
    enabled: normalizeBoolean(section.enabled, `${path}.enabled`),
    ...normalizeOptionalSpacing(section.spacingBeforePx, `${path}.spacingBeforePx`, sourceVersion),
  };

  switch (type) {
    case "summary":
      return { ...base, type, text: normalizeText(section.text, `${path}.text`) };
    case "skills":
      return {
        ...base,
        type,
        description: normalizeText(section.description, `${path}.description`),
      };
    case "work":
      return {
        ...base,
        type,
        items: normalizeItems(section.items, path, (item, itemPath) => ({
          ...normalizeItemBase(item, itemPath, sourceVersion),
          company: normalizeText(item.company, `${itemPath}.company`),
          role: normalizeText(item.role, `${itemPath}.role`),
          location: normalizeText(item.location, `${itemPath}.location`),
          startDate: normalizeMonth(item.startDate, `${itemPath}.startDate`),
          endDate: normalizeMonth(item.endDate, `${itemPath}.endDate`),
          isCurrent: normalizeBoolean(item.isCurrent, `${itemPath}.isCurrent`),
          description: normalizeText(item.description, `${itemPath}.description`),
        })),
      };
    case "education":
      return {
        ...base,
        type,
        items: normalizeItems(section.items, path, (item, itemPath) => ({
          ...normalizeItemBase(item, itemPath, sourceVersion),
          school: normalizeText(item.school, `${itemPath}.school`),
          major: normalizeText(item.major, `${itemPath}.major`),
          degree: normalizeText(item.degree, `${itemPath}.degree`),
          startDate: normalizeMonth(item.startDate, `${itemPath}.startDate`),
          endDate: normalizeMonth(item.endDate, `${itemPath}.endDate`),
          description: normalizeText(item.description, `${itemPath}.description`),
        })),
      };
    case "project":
      return {
        ...base,
        type,
        items: normalizeItems(section.items, path, (item, itemPath) => ({
          ...normalizeItemBase(item, itemPath, sourceVersion),
          name: normalizeText(item.name, `${itemPath}.name`),
          role: normalizeText(item.role, `${itemPath}.role`),
          startDate: normalizeMonth(item.startDate, `${itemPath}.startDate`),
          endDate: normalizeMonth(item.endDate, `${itemPath}.endDate`),
          isCurrent: normalizeBoolean(item.isCurrent, `${itemPath}.isCurrent`),
          description: normalizeText(item.description, `${itemPath}.description`),
        })),
      };
    case "awards":
      return {
        ...base,
        type,
        items: normalizeItems(section.items, path, (item, itemPath) => ({
          ...normalizeItemBase(item, itemPath, sourceVersion),
          title: normalizeText(item.title, `${itemPath}.title`),
          issuer: normalizeText(item.issuer, `${itemPath}.issuer`),
          date: normalizeMonth(item.date, `${itemPath}.date`),
          description: normalizeText(item.description, `${itemPath}.description`),
        })),
      };
    case "custom":
      return {
        ...base,
        type,
        items: normalizeItems(section.items, path, (item, itemPath) => ({
          ...normalizeItemBase(item, itemPath, sourceVersion),
          title: normalizeText(item.title, `${itemPath}.title`),
          subtitle: normalizeText(item.subtitle, `${itemPath}.subtitle`),
          location: normalizeText(item.location, `${itemPath}.location`),
          startDate: normalizeMonth(item.startDate, `${itemPath}.startDate`),
          endDate: normalizeMonth(item.endDate, `${itemPath}.endDate`),
          isCurrent: normalizeBoolean(item.isCurrent, `${itemPath}.isCurrent`),
          description: normalizeText(item.description, `${itemPath}.description`),
        })),
      };
  }
}

function normalizeItems<T>(
  value: unknown,
  sectionPath: string,
  normalize: (item: Record<string, unknown>, itemPath: string) => T,
): T[] {
  const items = expectArray(value, `${sectionPath}.items`, RESUME_ITEM_MAX_COUNT);
  const normalized = items.map((item, index) => {
    const itemPath = `${sectionPath}.items[${index}]`;
    return normalize(expectRecord(item, itemPath), itemPath);
  });
  ensureUniqueIds(normalized as Array<{ id: string }>, `${sectionPath}.items`);
  return normalized;
}

function normalizeItemBase(
  item: Record<string, unknown>,
  path: string,
  sourceVersion: 2 | 3,
): ResumeItemBase {
  return {
    id: normalizeRequiredString(item.id, `${path}.id`, 200),
    ...normalizeOptionalSpacing(item.spacingBeforePx, `${path}.spacingBeforePx`, sourceVersion),
  };
}

function normalizeOptionalSpacing(
  value: unknown,
  path: string,
  sourceVersion: 2 | 3,
): { spacingBeforePx?: number } {
  if (value === undefined || (sourceVersion === 2 && value == null)) return {};
  return { spacingBeforePx: normalizeNumber(value, path, 0, 64, true) };
}

function normalizeTitle(value: unknown, path: string): string {
  return normalizeRequiredString(value, path, RESUME_TITLE_MAX_LENGTH, true);
}

function normalizeSectionTitle(value: unknown, path: string): string {
  return normalizeRequiredString(value, path, 40, true);
}

function normalizeText(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new ResumeValidationError("必须是文本", path);
  }
  if (Array.from(value).length > RESUME_TEXT_MAX_LENGTH) {
    throw new ResumeValidationError("文本过长", path);
  }
  return value;
}

function normalizeRequiredString(
  value: unknown,
  path: string,
  maximumLength: number,
  trim = false,
): string {
  if (typeof value !== "string") {
    throw new ResumeValidationError("必须是文本", path);
  }
  const normalized = trim ? value.trim() : value;
  if (!normalized) throw new ResumeValidationError("不能为空", path);
  if (Array.from(normalized).length > maximumLength) {
    throw new ResumeValidationError("文本过长", path);
  }
  return normalized;
}

function normalizeBoolean(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") {
    throw new ResumeValidationError("必须是布尔值", path);
  }
  return value;
}

function normalizeNumber(
  value: unknown,
  path: string,
  minimum: number,
  maximum: number,
  integer = false,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < minimum ||
    value > maximum ||
    (integer && !Number.isInteger(value))
  ) {
    throw new ResumeValidationError(
      `必须是 ${minimum} 到 ${maximum} 之间的${integer ? "整数" : "数字"}`,
      path,
    );
  }
  return value;
}

function normalizeMonth(value: unknown, path: string): string {
  const month = normalizeText(value, path);
  if (!/^$|^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new ResumeValidationError("日期必须是 YYYY-MM 或留空", path);
  }
  return month;
}

function normalizeTimestamp(value: unknown, path: string): string {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    throw new ResumeValidationError("不是有效时间", path);
  }
  return new Date(value).toISOString();
}

function normalizeDate(value: Date, path: string): string {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new ResumeValidationError("不是有效时间", path);
  }
  return value.toISOString();
}

function normalizeAccentColor(value: unknown, path: string): AccentColor {
  if (typeof value !== "string") {
    throw new ResumeValidationError("颜色必须是文本", path);
  }
  if (value in ACCENT_COLORS) return value as PresetAccentColor;
  if (/^#[0-9a-f]{6}$/i.test(value)) return value as `#${string}`;
  throw new ResumeValidationError("不是有效的主题色", path);
}

function normalizeOptionalAvatar(value: unknown, path: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ResumeValidationError("头像必须是 Data URL", path);
  }
  if (
    !/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=\r\n]+$/i.test(value) ||
    value.length > 3_000_000
  ) {
    throw new ResumeValidationError("头像格式或大小无效", path);
  }
  return value;
}

function normalizeOptionalAvatarReference(
  value: unknown,
  path: string,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 3_000_000) {
    throw new ResumeValidationError("头像地址无效", path);
  }
  if (value.startsWith("data:")) return normalizeOptionalAvatar(value, path);
  if (
    value.startsWith("/") ||
    value.startsWith("blob:") ||
    value.startsWith("https://") ||
    value.startsWith("http://")
  ) {
    return value;
  }
  throw new ResumeValidationError("头像地址无效", path);
}

function normalizePageSize(value: number | undefined): ResumeListPageSize {
  if (value === undefined) return 12;
  if (value === 6 || value === 12 || value === 24) return value;
  return 12;
}

export function normalizeResumeListQuery(query: ResumeListQuery = {}): Required<ResumeListQuery> {
  const page = Number.isInteger(query.page) && (query.page ?? 0) > 0 ? query.page! : 1;
  const sorts: ResumeListSort[] = [
    "updated_desc",
    "updated_asc",
    "created_desc",
    "created_asc",
    "title_asc",
    "title_desc",
  ];
  const sort = query.sort && sorts.includes(query.sort) ? query.sort : "updated_desc";
  const status = query.status === "draft" || query.status === "completed" ? query.status : "all";
  return {
    page,
    pageSize: normalizePageSize(query.pageSize),
    query: typeof query.query === "string" ? query.query.trim() : "",
    sort,
    status,
  };
}

function expectRecord(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ResumeValidationError("必须是对象", path);
  }
  return value as Record<string, unknown>;
}

function expectArray(value: unknown, path: string, maximumLength: number): unknown[] {
  if (!Array.isArray(value)) throw new ResumeValidationError("必须是数组", path);
  if (value.length > maximumLength) throw new ResumeValidationError("项目过多", path);
  return value;
}

function ensureUniqueIds(items: Array<{ id: string }>, path: string): void {
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) throw new ResumeValidationError("ID 不能重复", path);
    ids.add(item.id);
  }
}

function isSectionType(value: unknown): value is ResumeSectionType {
  return (
    value === "summary" ||
    value === "work" ||
    value === "education" ||
    value === "project" ||
    value === "skills" ||
    value === "awards" ||
    value === "custom"
  );
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const source = value.replace(/^\uFEFF/, "").trim();
  if (!source) throw new ResumeValidationError("导入文件为空", "import");
  try {
    return JSON.parse(source) as unknown;
  } catch (error) {
    throw new ResumeValidationError(
      error instanceof Error ? `JSON 无法解析：${error.message}` : "JSON 无法解析",
      "import",
    );
  }
}

function cloneValue<T>(value: T): T {
  if (typeof globalThis.structuredClone === "function") {
    return globalThis.structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}
