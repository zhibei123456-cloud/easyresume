import type { ResumeDocument } from "@/app/lib/resume-model";

export type EditorMode = "local" | "cloud";

export type ProfileLink = {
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
  links: ProfileLink[];
};

export type SectionType =
  | "summary"
  | "work"
  | "education"
  | "project"
  | "skills"
  | "awards"
  | "custom";

export type SectionBase = {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  spacingBeforePx?: number;
};

export type DatedItem = {
  id: string;
  spacingBeforePx?: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
};

export type WorkItem = DatedItem & {
  company: string;
  role: string;
  location: string;
};

export type EducationItem = Omit<DatedItem, "isCurrent"> & {
  school: string;
  major: string;
  degree: string;
};

export type ProjectItem = DatedItem & {
  name: string;
  role: string;
};

export type AwardItem = {
  id: string;
  spacingBeforePx?: number;
  title: string;
  issuer: string;
  date: string;
  description: string;
};

export type CustomItem = DatedItem & {
  title: string;
  subtitle: string;
  location: string;
};

export type SummarySection = SectionBase & {
  type: "summary";
  text: string;
};

export type WorkSection = SectionBase & {
  type: "work";
  items: WorkItem[];
};

export type EducationSection = SectionBase & {
  type: "education";
  items: EducationItem[];
};

export type ProjectSection = SectionBase & {
  type: "project";
  items: ProjectItem[];
};

export type SkillsSection = SectionBase & {
  type: "skills";
  description: string;
};

export type AwardsSection = SectionBase & {
  type: "awards";
  items: AwardItem[];
};

export type CustomSection = SectionBase & {
  type: "custom";
  items: CustomItem[];
};

export type EditorSection =
  | SummarySection
  | WorkSection
  | EducationSection
  | ProjectSection
  | SkillsSection
  | AwardsSection
  | CustomSection;

export type PageMargins = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ResumeFormatting = {
  nameFontSizePx: number;
  sectionTitleFontSizePx: number;
  entryTitleFontSizePx: number;
  bodyFontSizePx: number;
  lineHeightRatio: number;
  pageMarginPx: PageMargins;
  sectionGapPx: number;
  entryGapPx: number;
  fontFamily: "source-han-sans" | "source-han-serif";
  accentColor: string;
};

export type EditorDocument = {
  id: string;
  title: string;
  status: "draft" | "completed";
  revision: number;
  hasAvatar: boolean;
  avatarDataUrl?: string | null;
  profileAlignment: "left" | "center" | "right";
  exportCount: number;
  contentVersion: 3;
  content: {
    profile: ResumeProfile;
    sections: EditorSection[];
    formatting: ResumeFormatting;
  };
  createdAt: string | number;
  updatedAt: string | number;
};

export type ResumeEditorClientProps = {
  mode: EditorMode;
  initialDocument: ResumeDocument;
  /** The data layer stores avatars separately from the v3 JSON document. */
  initialAvatarDataUrl?: string | null;
  onPersist: (
    document: ResumeDocument,
    expectedRevision?: number,
  ) => Promise<ResumeDocument | void> | ResumeDocument | void;
  onAvatarPersist?: (
    dataUrl: string | null,
  ) => Promise<ResumeDocument | void> | ResumeDocument | void;
  onBack: () => void;
};

export type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";
