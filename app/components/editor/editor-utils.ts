import type { ResumeDocument } from "@/app/lib/resume-model";
import type {
  AwardItem,
  CustomItem,
  EditorDocument,
  EditorSection,
  EducationItem,
  ProjectItem,
  ResumeFormatting,
  SectionType,
  WorkItem,
} from "./editor-types";

export const SECTION_LABELS: Record<SectionType, string> = {
  summary: "个人简介",
  work: "工作经历",
  education: "教育背景",
  project: "项目经历",
  skills: "专业技能",
  awards: "奖项荣誉",
  custom: "自定义板块",
};

export const DEFAULT_FORMATTING: ResumeFormatting = {
  nameFontSizePx: 28,
  sectionTitleFontSizePx: 16,
  entryTitleFontSizePx: 14,
  bodyFontSizePx: 13,
  lineHeightRatio: 1.55,
  pageMarginPx: { top: 42, right: 46, bottom: 42, left: 46 },
  sectionGapPx: 15,
  entryGapPx: 12,
  fontFamily: "source-han-sans",
  accentColor: "rust",
};

export const ACCENT_COLORS = [
  { value: "rust", label: "陶土", hex: "#a3482b" },
  { value: "charcoal", label: "炭灰", hex: "#374151" },
  { value: "teal", label: "青绿", hex: "#147d73" },
  { value: "navy", label: "海军蓝", hex: "#1f3a5f" },
  { value: "plum", label: "梅紫", hex: "#850477" },
  { value: "black", label: "墨黑", hex: "#000000" },
] as const;

export function accentHex(value: string) {
  if (/^#[\da-f]{3,8}$/i.test(value)) return value;
  return ACCENT_COLORS.find((color) => color.value === value)?.hex ?? "#b85c3f";
}

export function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function makeWorkItem(): WorkItem {
  return {
    id: createId("work"),
    company: "",
    role: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  };
}

export function makeEducationItem(): EducationItem {
  return {
    id: createId("education"),
    school: "",
    major: "",
    degree: "",
    startDate: "",
    endDate: "",
    description: "",
  };
}

export function makeProjectItem(): ProjectItem {
  return {
    id: createId("project"),
    name: "",
    role: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  };
}

export function makeAwardItem(): AwardItem {
  return {
    id: createId("award"),
    title: "",
    issuer: "",
    date: "",
    description: "",
  };
}

export function makeCustomItem(): CustomItem {
  return {
    id: createId("custom-item"),
    title: "",
    subtitle: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  };
}

export function makeSection(type: SectionType, title?: string): EditorSection {
  const base = {
    id: createId(type),
    title: title ?? SECTION_LABELS[type],
    enabled: true,
  };

  switch (type) {
    case "summary":
      return { ...base, type, text: "" };
    case "work":
      return { ...base, type, items: [] };
    case "education":
      return { ...base, type, items: [] };
    case "project":
      return { ...base, type, items: [] };
    case "skills":
      return { ...base, type, description: "" };
    case "awards":
      return { ...base, type, items: [] };
    case "custom":
      return { ...base, type, title: title ?? "自定义板块", items: [] };
  }
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function stringOr(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function boolOr(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function objectOrEmpty(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function normalizeFormatting(value: unknown): ResumeFormatting {
  const formatting = objectOrEmpty(value);
  const margins = objectOrEmpty(formatting.pageMarginPx);
  const fontFamily =
    formatting.fontFamily === "source-han-serif"
      ? "source-han-serif"
      : "source-han-sans";

  return {
    nameFontSizePx: numberOr(
      formatting.nameFontSizePx,
      DEFAULT_FORMATTING.nameFontSizePx,
    ),
    sectionTitleFontSizePx: numberOr(
      formatting.sectionTitleFontSizePx,
      DEFAULT_FORMATTING.sectionTitleFontSizePx,
    ),
    entryTitleFontSizePx: numberOr(
      formatting.entryTitleFontSizePx,
      DEFAULT_FORMATTING.entryTitleFontSizePx,
    ),
    bodyFontSizePx: numberOr(
      formatting.bodyFontSizePx,
      DEFAULT_FORMATTING.bodyFontSizePx,
    ),
    lineHeightRatio: numberOr(
      formatting.lineHeightRatio,
      DEFAULT_FORMATTING.lineHeightRatio,
    ),
    pageMarginPx: {
      top: numberOr(margins.top, DEFAULT_FORMATTING.pageMarginPx.top),
      right: numberOr(margins.right, DEFAULT_FORMATTING.pageMarginPx.right),
      bottom: numberOr(margins.bottom, DEFAULT_FORMATTING.pageMarginPx.bottom),
      left: numberOr(margins.left, DEFAULT_FORMATTING.pageMarginPx.left),
    },
    sectionGapPx: numberOr(
      formatting.sectionGapPx,
      DEFAULT_FORMATTING.sectionGapPx,
    ),
    entryGapPx: numberOr(
      formatting.entryGapPx,
      DEFAULT_FORMATTING.entryGapPx,
    ),
    fontFamily,
    accentColor: stringOr(
      formatting.accentColor,
      DEFAULT_FORMATTING.accentColor,
    ),
  };
}

function normalizeDatedItem(value: unknown) {
  const item = objectOrEmpty(value);
  return {
    id: stringOr(item.id, createId("item")),
    ...(typeof item.spacingBeforePx === "number"
      ? { spacingBeforePx: item.spacingBeforePx }
      : {}),
    startDate: stringOr(item.startDate),
    endDate: stringOr(item.endDate),
    isCurrent: boolOr(item.isCurrent, false),
    description: stringOr(item.description),
  };
}

function normalizeSection(value: unknown): EditorSection | null {
  const section = objectOrEmpty(value);
  const type = section.type;
  if (
    type !== "summary" &&
    type !== "work" &&
    type !== "education" &&
    type !== "project" &&
    type !== "skills" &&
    type !== "awards" &&
    type !== "custom"
  ) {
    return null;
  }

  const base = {
    id: stringOr(section.id, createId(type)),
    title: stringOr(section.title, SECTION_LABELS[type]),
    enabled: boolOr(section.enabled, true),
    ...(typeof section.spacingBeforePx === "number"
      ? { spacingBeforePx: section.spacingBeforePx }
      : {}),
  };
  const items = Array.isArray(section.items) ? section.items : [];

  if (type === "summary") {
    return { ...base, type, text: stringOr(section.text) };
  }
  if (type === "skills") {
    return { ...base, type, description: stringOr(section.description) };
  }
  if (type === "work") {
    return {
      ...base,
      type,
      items: items.map((raw) => {
        const item = objectOrEmpty(raw);
        return {
          ...normalizeDatedItem(item),
          company: stringOr(item.company),
          role: stringOr(item.role),
          location: stringOr(item.location),
        };
      }),
    };
  }
  if (type === "education") {
    return {
      ...base,
      type,
      items: items.map((raw) => {
        const item = objectOrEmpty(raw);
        const dated = normalizeDatedItem(item);
        return {
          id: dated.id,
          school: stringOr(item.school),
          major: stringOr(item.major),
          degree: stringOr(item.degree),
          startDate: dated.startDate,
          endDate: dated.endDate,
          description: dated.description,
          ...(dated.spacingBeforePx === undefined
            ? {}
            : { spacingBeforePx: dated.spacingBeforePx }),
        };
      }),
    };
  }
  if (type === "project") {
    return {
      ...base,
      type,
      items: items.map((raw) => {
        const item = objectOrEmpty(raw);
        return {
          ...normalizeDatedItem(item),
          name: stringOr(item.name),
          role: stringOr(item.role),
        };
      }),
    };
  }
  if (type === "awards") {
    return {
      ...base,
      type,
      items: items.map((raw) => {
        const item = objectOrEmpty(raw);
        return {
          id: stringOr(item.id, createId("award")),
          title: stringOr(item.title),
          issuer: stringOr(item.issuer),
          date: stringOr(item.date),
          description: stringOr(item.description),
          ...(typeof item.spacingBeforePx === "number"
            ? { spacingBeforePx: item.spacingBeforePx }
            : {}),
        };
      }),
    };
  }
  return {
    ...base,
    type: "custom",
    items: items.map((raw) => {
      const item = objectOrEmpty(raw);
      return {
        ...normalizeDatedItem(item),
        title: stringOr(item.title),
        subtitle: stringOr(item.subtitle),
        location: stringOr(item.location),
      };
    }),
  };
}

function normalizeSections(value: unknown) {
  const source = Array.isArray(value) ? value : [];
  const sections = source
    .map(normalizeSection)
    .filter((section): section is EditorSection => section !== null);

  const required: SectionType[] = [
    "summary",
    "work",
    "education",
    "project",
    "skills",
    "awards",
  ];
  for (const type of required) {
    if (!sections.some((section) => section.type === type)) {
      sections.push(makeSection(type));
    }
  }
  return sections;
}

export function coerceEditorDocument(
  value: unknown,
  fallback?: EditorDocument,
): EditorDocument {
  const envelope = objectOrEmpty(value);
  const base = fallback ?? {
    id: createId("resume"),
    title: "未命名简历",
    status: "draft" as const,
    revision: 0,
    hasAvatar: false,
    avatarDataUrl: null,
    profileAlignment: "left" as const,
    exportCount: 0,
    contentVersion: 3 as const,
    content: {
      profile: {
        fullName: "",
        targetRole: "",
        phone: "",
        email: "",
        location: "",
        links: [],
      },
      sections: [],
      formatting: DEFAULT_FORMATTING,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const content = objectOrEmpty(envelope.content);
  const profile = objectOrEmpty(content.profile);
  const rawLinks = Array.isArray(profile.links) ? profile.links : [];
  const alignment =
    envelope.profileAlignment === "center" ||
    envelope.profileAlignment === "right"
      ? envelope.profileAlignment
      : envelope.profileAlignment === "left"
        ? "left"
        : base.profileAlignment;
  const portableAvatar =
    typeof envelope.avatar === "string" ? envelope.avatar : undefined;
  const avatarDataUrl =
    typeof envelope.avatarDataUrl === "string"
      ? envelope.avatarDataUrl
      : portableAvatar ?? (envelope.avatarDataUrl === null ? null : base.avatarDataUrl);

  return {
    id: stringOr(envelope.id, base.id),
    title: stringOr(envelope.title, base.title),
    status: envelope.status === "completed" ? "completed" : "draft",
    revision: numberOr(envelope.revision, base.revision),
    hasAvatar:
      typeof envelope.hasAvatar === "boolean"
        ? envelope.hasAvatar
        : Boolean(avatarDataUrl),
    avatarDataUrl,
    profileAlignment: alignment,
    exportCount: numberOr(envelope.exportCount, base.exportCount),
    contentVersion: 3,
    content: {
      profile: {
        fullName: stringOr(profile.fullName, base.content.profile.fullName),
        targetRole: stringOr(
          profile.targetRole,
          base.content.profile.targetRole,
        ),
        phone: stringOr(profile.phone, base.content.profile.phone),
        email: stringOr(profile.email, base.content.profile.email),
        location: stringOr(profile.location, base.content.profile.location),
        links: rawLinks.map((raw) => {
          const link = objectOrEmpty(raw);
          return {
            id: stringOr(link.id, createId("link")),
            label: stringOr(link.label),
            url: stringOr(link.url),
          };
        }),
      },
      sections: normalizeSections(content.sections),
      formatting: normalizeFormatting(content.formatting),
    },
    createdAt:
      typeof envelope.createdAt === "number" ||
      typeof envelope.createdAt === "string"
        ? envelope.createdAt
        : base.createdAt,
    updatedAt:
      typeof envelope.updatedAt === "number" ||
      typeof envelope.updatedAt === "string"
        ? envelope.updatedAt
        : base.updatedAt,
  };
}

export function isResumeImport(value: unknown) {
  const envelope = objectOrEmpty(value);
  const content = objectOrEmpty(envelope.content);
  const profile = objectOrEmpty(content.profile);
  return (
    (envelope.version === 3 || envelope.contentVersion === 3) &&
    typeof profile.fullName === "string" &&
    Array.isArray(content.sections)
  );
}

export function toResumeDocument(document: EditorDocument): ResumeDocument {
  const safeTitle = Array.from(document.title.trim() || "未命名简历")
    .slice(0, 80)
    .join("");
  const sections = document.content.sections.map((section) => ({
    ...section,
    title: Array.from(section.title.trim() || SECTION_LABELS[section.type])
      .slice(0, 40)
      .join(""),
  })) as EditorSection[];
  return {
    ...document,
    title: safeTitle,
    content: { ...document.content, sections },
  } as unknown as ResumeDocument;
}

export function editableFingerprint(document: EditorDocument) {
  return JSON.stringify({
    title: document.title,
    exportCount: document.exportCount,
    hasAvatar: document.hasAvatar,
    avatarDataUrl: document.avatarDataUrl,
    profileAlignment: document.profileAlignment,
    content: document.content,
  });
}

export function moveInArray<T>(items: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return items;
  }
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function safeFileName(value: string) {
  return (value.trim() || "resume")
    .replace(/[\\/:*?"<>|]/g, "-")
    .slice(0, 80);
}

export function formatMonth(value: string, current?: boolean) {
  if (current) return "至今";
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{1,2})$/);
  return match ? `${match[1]}.${match[2].padStart(2, "0")}` : value;
}

export function displayDateRange(
  startDate: string,
  endDate: string,
  current?: boolean,
) {
  const start = formatMonth(startDate);
  const end = formatMonth(endDate, current);
  if (start && end) return `${start} — ${end}`;
  return start || end;
}

export function descriptionLines(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({
      bullet: /^[-*+]\s+/.test(line),
      text: line.replace(/^[-*+]\s+/, "").replace(/\*\*|__|`/g, ""),
    }));
}

export function portableV3(document: EditorDocument) {
  return {
    version: 3,
    title: document.title,
    profileAlignment: document.profileAlignment,
    content: document.content,
    avatar: document.hasAvatar ? document.avatarDataUrl ?? null : null,
  };
}
