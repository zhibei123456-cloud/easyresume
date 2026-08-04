"use client";

import type { ChangeEvent, ReactNode } from "react";
import type {
  AwardItem,
  CustomItem,
  EditorDocument,
  EditorSection,
  EducationItem,
  PageMargins,
  ProjectItem,
  ResumeFormatting,
  WorkItem,
} from "./editor-types";
import {
  ACCENT_COLORS,
  createId,
  makeAwardItem,
  makeCustomItem,
  makeEducationItem,
  makeProjectItem,
  makeWorkItem,
  moveInArray,
} from "./editor-utils";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[#ded8d2] bg-white px-3 py-2.5 text-[13px] text-[#2e2a27] outline-none transition placeholder:text-[#aaa39d] hover:border-[#c9c0b8] focus:border-[#ad5b40] focus:ring-2 focus:ring-[#ad5b40]/10";
const smallButtonClass =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-[#ddd6d0] bg-white px-2 text-xs font-medium text-[#665f59] transition hover:border-[#c6bbb2] hover:bg-[#f7f3ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b86143]/35 disabled:cursor-not-allowed disabled:opacity-35";

export function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "url" | "month";
  autoComplete?: string;
}) {
  return (
    <label className="block text-xs font-medium text-[#665f59]">
      {label}
      <input
        autoComplete={autoComplete}
        className={fieldClass}
        maxLength={1000}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
      />
    </label>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  rows = 5,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  rows?: number;
}) {
  return (
    <label className="block text-xs font-medium text-[#665f59]">
      <span className="flex items-baseline justify-between gap-3">
        <span>{label}</span>
        {hint ? <span className="font-normal text-[#9a918a]">{hint}</span> : null}
      </span>
      <textarea
        className={`${fieldClass} min-h-[108px] resize-y leading-6`}
        maxLength={10000}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        value={value}
      />
    </label>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#625b55]">
      <input
        checked={checked}
        className="peer sr-only"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      <span className="relative h-5 w-9 rounded-full bg-[#d9d2cb] transition peer-checked:bg-[#b85c3f] peer-focus-visible:ring-2 peer-focus-visible:ring-[#b85c3f]/30 after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-4" />
      <span>{label}</span>
    </label>
  );
}

function SectionIntro({
  section,
  onChange,
  onDelete,
}: {
  section: EditorSection;
  onChange: (section: EditorSection) => void;
  onDelete?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#e3ddd7] bg-[#faf8f5] p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
        <Field
          label="板块标题"
          onChange={(title) => onChange({ ...section, title })}
          value={section.title}
        />
        <label className="block text-xs font-medium text-[#665f59]">
          前置间距
          <div className="relative">
            <input
              aria-label="板块前置间距（像素）"
              className={`${fieldClass} pr-8`}
              max={80}
              min={0}
              onChange={(event) =>
                onChange({
                  ...section,
                  spacingBeforePx: Number(event.target.value) || 0,
                })
              }
              type="number"
              value={section.spacingBeforePx ?? 0}
            />
            <span className="pointer-events-none absolute bottom-[11px] right-3 text-xs text-[#9a918a]">
              px
            </span>
          </div>
        </label>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <Toggle
          checked={section.enabled}
          label="在简历中显示"
          onChange={(enabled) => onChange({ ...section, enabled })}
        />
        {onDelete ? (
          <button
            className="rounded-lg px-2 py-1.5 text-xs font-medium text-[#aa4f3a] transition hover:bg-[#f7e8e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30"
            onClick={onDelete}
            type="button"
          >
            删除板块
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ItemCard({
  label,
  index,
  total,
  onMove,
  onDelete,
  children,
}: {
  label: string;
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
  onDelete: () => void;
  children: ReactNode;
}) {
  return (
    <details
      className="group rounded-2xl border border-[#e2dcd6] bg-white shadow-[0_1px_0_rgba(60,45,34,0.03)]"
      open
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#b85c3f]/25">
        <span aria-hidden="true" className="text-[#b4aba3] transition group-open:rotate-90">
          ›
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#38332f]">
          {label || `第 ${index + 1} 条`}
        </span>
        <span className="text-[11px] text-[#a09891]">{index + 1}/{total}</span>
      </summary>
      <div className="border-t border-[#eee9e4] px-4 pb-4 pt-3">
        <div className="space-y-4">{children}</div>
        <div className="mt-4 flex items-center justify-between border-t border-[#f0ebe6] pt-3">
          <div className="flex gap-1.5">
            <button
              aria-label={`上移${label || "此条目"}`}
              className={smallButtonClass}
              disabled={index === 0}
              onClick={() => onMove(-1)}
              title="上移"
              type="button"
            >
              ↑
            </button>
            <button
              aria-label={`下移${label || "此条目"}`}
              className={smallButtonClass}
              disabled={index === total - 1}
              onClick={() => onMove(1)}
              title="下移"
              type="button"
            >
              ↓
            </button>
          </div>
          <button
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#aa4f3a] transition hover:bg-[#f8e9e4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30"
            onClick={onDelete}
            type="button"
          >
            删除条目
          </button>
        </div>
      </div>
    </details>
  );
}

function CurrentDateFields({
  startDate,
  endDate,
  isCurrent,
  onChange,
}: {
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  onChange: (patch: { startDate?: string; endDate?: string; isCurrent?: boolean }) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field
        label="开始时间"
        onChange={(value) => onChange({ startDate: value })}
        type="month"
        value={startDate}
      />
      <div>
        <Field
          label="结束时间"
          onChange={(value) => onChange({ endDate: value })}
          type="month"
          value={endDate}
        />
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-[#716963]">
          <input
            checked={isCurrent}
            className="h-4 w-4 accent-[#b85c3f]"
            onChange={(event) =>
              onChange({
                isCurrent: event.target.checked,
                ...(event.target.checked ? { endDate: "" } : {}),
              })
            }
            type="checkbox"
          />
          至今
        </label>
      </div>
    </div>
  );
}

function AddItemButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#ccbfb5] bg-[#fbf8f5] px-4 py-3 text-sm font-medium text-[#965039] transition hover:border-[#b85c3f] hover:bg-[#f7eee9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30"
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className="text-lg leading-none">＋</span>
      {label}
    </button>
  );
}

function updateItem<T extends { id: string }>(items: T[], id: string, patch: Partial<T>) {
  return items.map((item) => (item.id === id ? { ...item, ...patch } : item));
}

function removeItem<T extends { id: string }>(items: T[], id: string) {
  return items.filter((item) => item.id !== id);
}

export function SectionForm({
  section,
  onChange,
  onDeleteCustom,
}: {
  section: EditorSection;
  onChange: (section: EditorSection) => void;
  onDeleteCustom?: () => void;
}) {
  const intro = (
    <SectionIntro
      onChange={onChange}
      onDelete={section.type === "custom" ? onDeleteCustom : undefined}
      section={section}
    />
  );

  if (section.type === "summary") {
    return (
      <div className="space-y-4">
        {intro}
        <TextAreaField
          hint={`${section.text.length} 字`}
          label="简介内容"
          onChange={(text) => onChange({ ...section, text })}
          placeholder="用 3–5 句话概括你的方向、优势与可验证的成果。"
          rows={8}
          value={section.text}
        />
      </div>
    );
  }

  if (section.type === "skills") {
    return (
      <div className="space-y-4">
        {intro}
        <TextAreaField
          hint="每行一组，更易阅读"
          label="技能内容"
          onChange={(description) => onChange({ ...section, description })}
          placeholder={"产品设计：Figma、用户研究、交互原型\n数据分析：SQL、Python、Tableau"}
          rows={9}
          value={section.description}
        />
      </div>
    );
  }

  if (section.type === "work") {
    return (
      <div className="space-y-4">
        {intro}
        <div className="space-y-3">
          {section.items.map((item, index) => (
            <ItemCard
              index={index}
              key={item.id}
              label={item.company || item.role || `工作经历 ${index + 1}`}
              onDelete={() => onChange({ ...section, items: removeItem(section.items, item.id) })}
              onMove={(direction) =>
                onChange({ ...section, items: moveInArray(section.items, index, index + direction) })
              }
              total={section.items.length}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="公司 / 组织"
                  onChange={(company) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { company }) })
                  }
                  placeholder="公司名称"
                  value={item.company}
                />
                <Field
                  label="职位"
                  onChange={(role) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { role }) })
                  }
                  placeholder="产品经理"
                  value={item.role}
                />
              </div>
              <Field
                label="地点"
                onChange={(location) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { location }) })
                }
                placeholder="上海 / 远程"
                value={item.location}
              />
              <CurrentDateFields
                endDate={item.endDate}
                isCurrent={item.isCurrent}
                onChange={(patch) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, patch) })
                }
                startDate={item.startDate}
              />
              <TextAreaField
                hint="每行以 - 开头可显示项目符号"
                label="工作成果"
                onChange={(description) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { description }) })
                }
                placeholder={"- 负责……，将核心指标提升 32%\n- 与设计、研发协作完成……"}
                rows={5}
                value={item.description}
              />
            </ItemCard>
          ))}
        </div>
        <AddItemButton
          label="添加工作经历"
          onClick={() => onChange({ ...section, items: [...section.items, makeWorkItem()] })}
        />
      </div>
    );
  }

  if (section.type === "education") {
    return (
      <div className="space-y-4">
        {intro}
        <div className="space-y-3">
          {section.items.map((item, index) => (
            <ItemCard
              index={index}
              key={item.id}
              label={item.school || `教育经历 ${index + 1}`}
              onDelete={() => onChange({ ...section, items: removeItem(section.items, item.id) })}
              onMove={(direction) =>
                onChange({ ...section, items: moveInArray(section.items, index, index + direction) })
              }
              total={section.items.length}
            >
              <Field
                label="学校"
                onChange={(school) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { school }) })
                }
                placeholder="大学名称"
                value={item.school}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="学历"
                  onChange={(degree) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { degree }) })
                  }
                  placeholder="本科"
                  value={item.degree}
                />
                <Field
                  label="专业"
                  onChange={(major) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { major }) })
                  }
                  placeholder="信息管理"
                  value={item.major}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="开始时间"
                  onChange={(startDate) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { startDate }) })
                  }
                  type="month"
                  value={item.startDate}
                />
                <Field
                  label="结束时间"
                  onChange={(endDate) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { endDate }) })
                  }
                  type="month"
                  value={item.endDate}
                />
              </div>
              <TextAreaField
                label="补充说明"
                onChange={(description) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { description }) })
                }
                placeholder="主修课程、绩点、荣誉或研究方向"
                rows={4}
                value={item.description}
              />
            </ItemCard>
          ))}
        </div>
        <AddItemButton
          label="添加教育经历"
          onClick={() =>
            onChange({ ...section, items: [...section.items, makeEducationItem()] })
          }
        />
      </div>
    );
  }

  if (section.type === "project") {
    return (
      <div className="space-y-4">
        {intro}
        <div className="space-y-3">
          {section.items.map((item, index) => (
            <ItemCard
              index={index}
              key={item.id}
              label={item.name || `项目经历 ${index + 1}`}
              onDelete={() => onChange({ ...section, items: removeItem(section.items, item.id) })}
              onMove={(direction) =>
                onChange({ ...section, items: moveInArray(section.items, index, index + direction) })
              }
              total={section.items.length}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="项目名称"
                  onChange={(name) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { name }) })
                  }
                  placeholder="项目名称"
                  value={item.name}
                />
                <Field
                  label="担任角色"
                  onChange={(role) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { role }) })
                  }
                  placeholder="负责人 / 核心成员"
                  value={item.role}
                />
              </div>
              <CurrentDateFields
                endDate={item.endDate}
                isCurrent={item.isCurrent}
                onChange={(patch) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, patch) })
                }
                startDate={item.startDate}
              />
              <TextAreaField
                hint="说明目标、行动和结果"
                label="项目描述"
                onChange={(description) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { description }) })
                }
                placeholder={"- 针对……设计并交付……\n- 最终获得……"}
                rows={5}
                value={item.description}
              />
            </ItemCard>
          ))}
        </div>
        <AddItemButton
          label="添加项目经历"
          onClick={() => onChange({ ...section, items: [...section.items, makeProjectItem()] })}
        />
      </div>
    );
  }

  if (section.type === "awards") {
    return (
      <div className="space-y-4">
        {intro}
        <div className="space-y-3">
          {section.items.map((item, index) => (
            <ItemCard
              index={index}
              key={item.id}
              label={item.title || `奖项 ${index + 1}`}
              onDelete={() => onChange({ ...section, items: removeItem(section.items, item.id) })}
              onMove={(direction) =>
                onChange({ ...section, items: moveInArray(section.items, index, index + direction) })
              }
              total={section.items.length}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="奖项名称"
                  onChange={(title) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { title }) })
                  }
                  placeholder="奖项或证书名称"
                  value={item.title}
                />
                <Field
                  label="颁发机构"
                  onChange={(issuer) =>
                    onChange({ ...section, items: updateItem(section.items, item.id, { issuer }) })
                  }
                  placeholder="颁发机构"
                  value={item.issuer}
                />
              </div>
              <Field
                label="获得时间"
                onChange={(date) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { date }) })
                }
                type="month"
                value={item.date}
              />
              <TextAreaField
                label="补充说明"
                onChange={(description) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { description }) })
                }
                placeholder="名次、评选范围或含金量"
                rows={4}
                value={item.description}
              />
            </ItemCard>
          ))}
        </div>
        <AddItemButton
          label="添加奖项"
          onClick={() => onChange({ ...section, items: [...section.items, makeAwardItem()] })}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {intro}
      <div className="space-y-3">
        {section.items.map((item, index) => (
          <ItemCard
            index={index}
            key={item.id}
            label={item.title || `自定义条目 ${index + 1}`}
            onDelete={() => onChange({ ...section, items: removeItem(section.items, item.id) })}
            onMove={(direction) =>
              onChange({ ...section, items: moveInArray(section.items, index, index + direction) })
            }
            total={section.items.length}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="主标题"
                onChange={(title) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { title }) })
                }
                placeholder="组织 / 活动 / 内容名称"
                value={item.title}
              />
              <Field
                label="副标题"
                onChange={(subtitle) =>
                  onChange({ ...section, items: updateItem(section.items, item.id, { subtitle }) })
                }
                placeholder="角色 / 类型"
                value={item.subtitle}
              />
            </div>
            <Field
              label="地点"
              onChange={(location) =>
                onChange({ ...section, items: updateItem(section.items, item.id, { location }) })
              }
              placeholder="可选"
              value={item.location}
            />
            <CurrentDateFields
              endDate={item.endDate}
              isCurrent={item.isCurrent}
              onChange={(patch) =>
                onChange({ ...section, items: updateItem(section.items, item.id, patch) })
              }
              startDate={item.startDate}
            />
            <TextAreaField
              label="描述"
              onChange={(description) =>
                onChange({ ...section, items: updateItem(section.items, item.id, { description }) })
              }
              placeholder="职责、行动与成果"
              rows={5}
              value={item.description}
            />
          </ItemCard>
        ))}
      </div>
      <AddItemButton
        label="添加条目"
        onClick={() => onChange({ ...section, items: [...section.items, makeCustomItem()] })}
      />
    </div>
  );
}

export function ProfileForm({
  document,
  onChange,
  onMessage,
}: {
  document: EditorDocument;
  onChange: (document: EditorDocument) => void;
  onMessage: (message: string, tone?: "neutral" | "error") => void;
}) {
  const profile = document.content.profile;
  const setProfile = (patch: Partial<typeof profile>) =>
    onChange({
      ...document,
      content: { ...document.content, profile: { ...profile, ...patch } },
    });

  const uploadAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onMessage("请选择 JPG、PNG 或 WebP 图片。", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onMessage("头像图片不能超过 5 MB。", "error");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => onMessage("头像读取失败，请重试。", "error");
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      onChange({ ...document, hasAvatar: true, avatarDataUrl: reader.result });
      onMessage("头像已更新。", "neutral");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#e3ddd7] bg-[#faf8f5] p-4">
        <p className="text-xs font-medium text-[#665f59]">头像</p>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#ddd5ce] bg-[#eee9e4] text-xl font-semibold text-[#9b9189]">
            {document.hasAvatar && document.avatarDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="当前头像" className="h-full w-full object-cover" src={document.avatarDataUrl} />
            ) : (
              profile.fullName.trim().slice(0, 1) || "人"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-[#d8d0c9] bg-white px-3 py-2 text-xs font-medium text-[#5f5852] transition hover:border-[#b85c3f] hover:text-[#9c4f38] focus-within:ring-2 focus-within:ring-[#b85c3f]/25">
              上传头像
              <input
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={uploadAvatar}
                type="file"
              />
            </label>
            {document.hasAvatar ? (
              <button
                className="ml-2 rounded-lg px-2 py-2 text-xs text-[#a24e39] hover:bg-[#f6e7e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/25"
                onClick={() => onChange({ ...document, hasAvatar: false, avatarDataUrl: null })}
                type="button"
              >
                移除
              </button>
            ) : null}
            <p className="mt-2 text-[11px] leading-5 text-[#948b84]">建议使用清晰方形照片，最大 5 MB。</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          autoComplete="name"
          label="姓名"
          onChange={(fullName) => setProfile({ fullName })}
          placeholder="你的姓名"
          value={profile.fullName}
        />
        <Field
          label="求职方向"
          onChange={(targetRole) => setProfile({ targetRole })}
          placeholder="产品经理 / 前端工程师"
          value={profile.targetRole}
        />
        <Field
          autoComplete="tel"
          label="手机"
          onChange={(phone) => setProfile({ phone })}
          placeholder="138 0000 0000"
          type="tel"
          value={profile.phone}
        />
        <Field
          autoComplete="email"
          label="邮箱"
          onChange={(email) => setProfile({ email })}
          placeholder="name@example.com"
          type="email"
          value={profile.email}
        />
      </div>
      <Field
        autoComplete="address-level2"
        label="所在地"
        onChange={(location) => setProfile({ location })}
        placeholder="上海"
        value={profile.location}
      />

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-medium text-[#38332f]">个人链接</h3>
            <p className="mt-0.5 text-[11px] text-[#948b84]">作品集、GitHub、博客或社交主页</p>
          </div>
          <button
            className={smallButtonClass}
            onClick={() =>
              setProfile({
                links: [...profile.links, { id: createId("link"), label: "个人主页", url: "" }],
              })
            }
            type="button"
          >
            ＋ 添加
          </button>
        </div>
        <div className="space-y-2">
          {profile.links.map((link) => (
            <div
              className="grid grid-cols-[110px_minmax(0,1fr)_34px] gap-2 rounded-xl border border-[#e3ddd7] bg-white p-2"
              key={link.id}
            >
              <input
                aria-label="链接名称"
                className="min-w-0 rounded-lg border border-[#e5dfd9] px-2.5 py-2 text-xs outline-none focus:border-[#b85c3f] focus:ring-2 focus:ring-[#b85c3f]/10"
                onChange={(event) =>
                  setProfile({
                    links: profile.links.map((item) =>
                      item.id === link.id ? { ...item, label: event.target.value } : item,
                    ),
                  })
                }
                placeholder="作品集"
                value={link.label}
              />
              <input
                aria-label={`${link.label || "个人"}链接地址`}
                className="min-w-0 rounded-lg border border-[#e5dfd9] px-2.5 py-2 text-xs outline-none focus:border-[#b85c3f] focus:ring-2 focus:ring-[#b85c3f]/10"
                onChange={(event) =>
                  setProfile({
                    links: profile.links.map((item) =>
                      item.id === link.id ? { ...item, url: event.target.value } : item,
                    ),
                  })
                }
                placeholder="https://"
                type="url"
                value={link.url}
              />
              <button
                aria-label={`删除${link.label || "个人"}链接`}
                className="rounded-lg text-[#a8503b] hover:bg-[#f7e9e4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/25"
                onClick={() => setProfile({ links: profile.links.filter((item) => item.id !== link.id) })}
                title="删除链接"
                type="button"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "px",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block rounded-xl border border-[#e4ded8] bg-white px-3 py-3 text-xs font-medium text-[#665f59]">
      <span className="flex items-center justify-between gap-3">
        <span>{label}</span>
        <span className="tabular-nums text-[#9b5540]">{value}{unit}</span>
      </span>
      <input
        aria-label={label}
        className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#ded7d0] accent-[#b85c3f]"
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}

export function LayoutForm({
  document,
  onChange,
}: {
  document: EditorDocument;
  onChange: (document: EditorDocument) => void;
}) {
  const formatting = document.content.formatting;
  const setFormatting = (patch: Partial<ResumeFormatting>) =>
    onChange({
      ...document,
      content: {
        ...document.content,
        formatting: { ...formatting, ...patch },
      },
    });
  const setMargins = (patch: Partial<PageMargins>) =>
    setFormatting({ pageMarginPx: { ...formatting.pageMarginPx, ...patch } });

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-sm font-semibold text-[#38332f]">视觉风格</h3>
        <div className="mt-3 space-y-4 rounded-2xl border border-[#e3ddd7] bg-[#faf8f5] p-4">
          <label className="block text-xs font-medium text-[#665f59]">
            字体风格
            <select
              className={fieldClass}
              onChange={(event) =>
                setFormatting({
                  fontFamily: event.target.value as ResumeFormatting["fontFamily"],
                })
              }
              value={formatting.fontFamily}
            >
              <option value="source-han-sans">现代黑体</option>
              <option value="source-han-serif">典雅宋体</option>
            </select>
          </label>
          <div>
            <p className="text-xs font-medium text-[#665f59]">主题色</p>
            <div className="mt-2 grid grid-cols-6 gap-2" role="radiogroup" aria-label="主题色">
              {ACCENT_COLORS.map((color) => {
                const selected = formatting.accentColor === color.value;
                return (
                  <button
                    aria-checked={selected}
                    aria-label={color.label}
                    className={`flex aspect-square items-center justify-center rounded-full border-2 p-[3px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/35 ${selected ? "border-[#4d4540]" : "border-transparent hover:border-[#d0c7c0]"}`}
                    key={color.value}
                    onClick={() => setFormatting({ accentColor: color.value })}
                    role="radio"
                    title={color.label}
                    type="button"
                  >
                    <span className="h-full w-full rounded-full" style={{ backgroundColor: color.hex }} />
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-[#665f59]">页眉对齐</p>
            <div className="mt-2 grid grid-cols-3 rounded-xl border border-[#ded7d0] bg-white p-1">
              {(["left", "center", "right"] as const).map((alignment) => (
                <button
                  aria-pressed={document.profileAlignment === alignment}
                  className={`rounded-lg px-2 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/25 ${
                    document.profileAlignment === alignment
                      ? "bg-[#3b3531] text-white shadow-sm"
                      : "text-[#756d66] hover:bg-[#f2ede8]"
                  }`}
                  key={alignment}
                  onClick={() => onChange({ ...document, profileAlignment: alignment })}
                  type="button"
                >
                  {alignment === "left" ? "左对齐" : alignment === "center" ? "居中" : "右对齐"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-[#38332f]">字号与行高</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <RangeField
            label="姓名字号"
            max={42}
            min={20}
            onChange={(nameFontSizePx) => setFormatting({ nameFontSizePx })}
            value={formatting.nameFontSizePx}
          />
          <RangeField
            label="板块标题"
            max={22}
            min={12}
            onChange={(sectionTitleFontSizePx) => setFormatting({ sectionTitleFontSizePx })}
            value={formatting.sectionTitleFontSizePx}
          />
          <RangeField
            label="条目标题"
            max={19}
            min={11}
            onChange={(entryTitleFontSizePx) => setFormatting({ entryTitleFontSizePx })}
            value={formatting.entryTitleFontSizePx}
          />
          <RangeField
            label="正文字号"
            max={18}
            min={10}
            onChange={(bodyFontSizePx) => setFormatting({ bodyFontSizePx })}
            value={formatting.bodyFontSizePx}
          />
          <div className="sm:col-span-2">
            <RangeField
              label="行高"
              max={2}
              min={1.2}
              onChange={(lineHeightRatio) => setFormatting({ lineHeightRatio })}
              step={0.05}
              unit="×"
              value={formatting.lineHeightRatio}
            />
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-[#38332f]">页面边距</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(
            [
              ["top", "上边距"],
              ["right", "右边距"],
              ["bottom", "下边距"],
              ["left", "左边距"],
            ] as const
          ).map(([key, label]) => (
            <RangeField
              key={key}
              label={label}
              max={80}
              min={20}
              onChange={(value) => setMargins({ [key]: value })}
              value={formatting.pageMarginPx[key]}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-[#38332f]">内容间距</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <RangeField
            label="板块间距"
            max={32}
            min={0}
            onChange={(sectionGapPx) => setFormatting({ sectionGapPx })}
            value={formatting.sectionGapPx}
          />
          <RangeField
            label="条目间距"
            max={28}
            min={0}
            onChange={(entryGapPx) => setFormatting({ entryGapPx })}
            value={formatting.entryGapPx}
          />
        </div>
      </section>
    </div>
  );
}

export type { AwardItem, CustomItem, EducationItem, ProjectItem, WorkItem };
