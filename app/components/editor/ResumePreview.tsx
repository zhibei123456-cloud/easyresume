"use client";

import type { CSSProperties, ReactNode } from "react";
import type {
  AwardItem,
  CustomItem,
  EditorDocument,
  EditorSection,
  EducationItem,
  ProjectItem,
  WorkItem,
} from "./editor-types";
import {
  accentHex,
  descriptionLines,
  displayDateRange,
} from "./editor-utils";

type ResumePreviewProps = {
  document: EditorDocument;
};

function joinMeaningful(values: Array<string | undefined>, separator = " · ") {
  return values.map((value) => value?.trim()).filter(Boolean).join(separator);
}

function DescriptionBlock({ value }: { value: string }) {
  const lines = descriptionLines(value);
  if (!lines.length) return null;
  const hasBullets = lines.some((line) => line.bullet);

  if (!hasBullets) {
    return (
      <div className="whitespace-pre-wrap text-pretty">
        {lines.map((line) => line.text).join("\n")}
      </div>
    );
  }

  return (
    <div className="space-y-[3px]">
      {lines.map((line, index) =>
        line.bullet ? (
          <div className="grid grid-cols-[10px_1fr] gap-1" key={`${line.text}-${index}`}>
            <span aria-hidden="true">•</span>
            <span>{line.text}</span>
          </div>
        ) : (
          <p key={`${line.text}-${index}`}>{line.text}</p>
        ),
      )}
    </div>
  );
}

function EntryShell({
  title,
  subtitle,
  meta,
  description,
  entryGap,
  spacingBefore,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  description?: string;
  entryGap: number;
  spacingBefore?: number;
}) {
  if (!title && !subtitle && !meta && !description) return null;
  return (
    <article
      className="break-inside-avoid"
      style={{ marginBottom: entryGap, marginTop: spacingBefore ?? 0 }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
        <div className="min-w-0">
          <span className="font-semibold text-[#24211f]">{title || "未填写"}</span>
          {subtitle ? <span className="text-[#55504b]"> · {subtitle}</span> : null}
        </div>
        {meta ? (
          <div className="whitespace-nowrap text-[0.92em] text-[#716a64]">{meta}</div>
        ) : null}
      </div>
      {description ? (
        <div className="mt-1 text-[#4f4a46]">
          <DescriptionBlock value={description} />
        </div>
      ) : null}
    </article>
  );
}

function WorkEntries({ items, entryGap }: { items: WorkItem[]; entryGap: number }) {
  return items.map((item) => (
    <EntryShell
      key={item.id}
      title={joinMeaningful([item.company, item.role])}
      subtitle={item.location}
      meta={displayDateRange(item.startDate, item.endDate, item.isCurrent)}
      description={item.description}
      entryGap={entryGap}
      spacingBefore={item.spacingBeforePx}
    />
  ));
}

function EducationEntries({
  items,
  entryGap,
}: {
  items: EducationItem[];
  entryGap: number;
}) {
  return items.map((item) => (
    <EntryShell
      key={item.id}
      title={item.school}
      subtitle={joinMeaningful([item.degree, item.major])}
      meta={displayDateRange(item.startDate, item.endDate)}
      description={item.description}
      entryGap={entryGap}
      spacingBefore={item.spacingBeforePx}
    />
  ));
}

function ProjectEntries({
  items,
  entryGap,
}: {
  items: ProjectItem[];
  entryGap: number;
}) {
  return items.map((item) => (
    <EntryShell
      key={item.id}
      title={item.name}
      subtitle={item.role}
      meta={displayDateRange(item.startDate, item.endDate, item.isCurrent)}
      description={item.description}
      entryGap={entryGap}
      spacingBefore={item.spacingBeforePx}
    />
  ));
}

function AwardEntries({
  items,
  entryGap,
}: {
  items: AwardItem[];
  entryGap: number;
}) {
  return items.map((item) => (
    <EntryShell
      key={item.id}
      title={item.title}
      subtitle={item.issuer}
      meta={item.date}
      description={item.description}
      entryGap={entryGap}
      spacingBefore={item.spacingBeforePx}
    />
  ));
}

function CustomEntries({
  items,
  entryGap,
}: {
  items: CustomItem[];
  entryGap: number;
}) {
  return items.map((item) => (
    <EntryShell
      key={item.id}
      title={item.title}
      subtitle={joinMeaningful([item.subtitle, item.location])}
      meta={displayDateRange(item.startDate, item.endDate, item.isCurrent)}
      description={item.description}
      entryGap={entryGap}
      spacingBefore={item.spacingBeforePx}
    />
  ));
}

function sectionContent(section: EditorSection, entryGap: number): ReactNode {
  switch (section.type) {
    case "summary":
      return section.text ? <DescriptionBlock value={section.text} /> : null;
    case "work":
      return <WorkEntries items={section.items} entryGap={entryGap} />;
    case "education":
      return <EducationEntries items={section.items} entryGap={entryGap} />;
    case "project":
      return <ProjectEntries items={section.items} entryGap={entryGap} />;
    case "skills":
      return section.description ? (
        <DescriptionBlock value={section.description} />
      ) : null;
    case "awards":
      return <AwardEntries items={section.items} entryGap={entryGap} />;
    case "custom":
      return <CustomEntries items={section.items} entryGap={entryGap} />;
  }
}

function hasContent(section: EditorSection) {
  if (section.type === "summary") return Boolean(section.text.trim());
  if (section.type === "skills") return Boolean(section.description.trim());
  return section.items.length > 0;
}

export function ResumePreview({ document }: ResumePreviewProps) {
  const { profile, sections, formatting } = document.content;
  const color = accentHex(formatting.accentColor);
  const align = document.profileAlignment;
  const contactItems: Array<{ label: string; href?: string }> = [
    { label: profile.phone },
    { label: profile.email, href: profile.email ? `mailto:${profile.email}` : undefined },
    { label: profile.location },
    ...profile.links.map((link) => ({
      label: link.label || link.url,
      href: /^https?:\/\//i.test(link.url) ? link.url : undefined,
    })),
  ].filter((item) => item.label.trim());
  const fontFamily =
    formatting.fontFamily === "source-han-serif"
      ? '"Noto Serif SC", "Songti SC", SimSun, serif'
      : '"Noto Sans SC", "Microsoft YaHei", Arial, sans-serif';
  const pageStyle: CSSProperties = {
    paddingTop: formatting.pageMarginPx.top,
    paddingRight: formatting.pageMarginPx.right,
    paddingBottom: formatting.pageMarginPx.bottom,
    paddingLeft: formatting.pageMarginPx.left,
    fontFamily,
    fontSize: formatting.bodyFontSizePx,
    lineHeight: formatting.lineHeightRatio,
    color: "#332f2c",
  };
  const headerDirection =
    align === "center" ? "flex-col" : align === "right" ? "flex-row-reverse" : "flex-row";
  const alignmentClasses =
    align === "center"
      ? "items-center text-center"
      : align === "right"
        ? "items-start text-right"
        : "items-start text-left";
  const contactJustify =
    align === "center"
      ? "justify-center"
      : align === "right"
        ? "justify-end"
        : "justify-start";

  return (
    <div
      aria-label="A4 简历实时预览"
      className="resume-a4-page relative mx-auto min-h-[1123px] w-full max-w-[794px] overflow-hidden bg-white shadow-[0_18px_50px_rgba(47,39,31,0.16)] print:shadow-none"
      id="resume-a4-page"
      role="document"
      style={pageStyle}
    >
      <header className={`flex gap-5 ${headerDirection} ${alignmentClasses}`}>
        {document.hasAvatar && document.avatarDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`${profile.fullName || "求职者"}的头像`}
            className="h-[76px] w-[76px] shrink-0 rounded-full border border-[#e9e2dc] object-cover"
            src={document.avatarDataUrl}
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <h1
            className="break-words font-semibold tracking-[0.08em] text-[#24211f]"
            style={{ fontSize: formatting.nameFontSizePx }}
          >
            {profile.fullName || "你的姓名"}
          </h1>
          {profile.targetRole ? (
            <p className="mt-1 font-medium" style={{ color }}>
              {profile.targetRole}
            </p>
          ) : null}
          {contactItems.length ? (
            <div
              className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.92em] text-[#68615c] ${contactJustify}`}
            >
              {contactItems.map((item, index) => (
                <span className="inline-flex items-center gap-2" key={`${item.label}-${index}`}>
                  {index > 0 ? <span className="text-[#b8afa8]">•</span> : null}
                  {item.href ? (
                    <a
                      className="underline decoration-transparent underline-offset-2 transition hover:decoration-current"
                      href={item.href}
                      rel="noreferrer"
                      target={item.href.startsWith("http") ? "_blank" : undefined}
                    >
                      {item.label}
                    </a>
                  ) : (
                    item.label
                  )}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <main className="mt-5">
        {sections
          .filter((section) => section.enabled && hasContent(section))
          .map((section, index) => (
            <section
              className="break-inside-auto"
              key={section.id}
              style={{
                marginTop:
                  (section.spacingBeforePx ?? 0) +
                  (index === 0 ? 0 : formatting.sectionGapPx),
              }}
            >
              <h2
                className="mb-2 border-b pb-[3px] font-semibold tracking-[0.12em]"
                style={{
                  borderColor: `${color}55`,
                  color,
                  fontSize: formatting.sectionTitleFontSizePx,
                }}
              >
                {section.title}
              </h2>
              <div
                style={{
                  fontSize:
                    section.type === "summary" || section.type === "skills"
                      ? formatting.bodyFontSizePx
                      : formatting.entryTitleFontSizePx,
                }}
              >
                {sectionContent(section, formatting.entryGapPx)}
              </div>
            </section>
          ))}
      </main>
    </div>
  );
}
