"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { createResumeExport, parseResumeImport } from "@/app/lib/resume-model";
import { LayoutForm, ProfileForm, SectionForm } from "./EditorForms";
import { ResumePreview } from "./ResumePreview";
import type {
  EditorDocument,
  EditorSection,
  ResumeEditorClientProps,
  SaveState,
} from "./editor-types";
import {
  SECTION_LABELS,
  coerceEditorDocument,
  editableFingerprint,
  makeSection,
  moveInArray,
  safeFileName,
  toResumeDocument,
} from "./editor-utils";

const iconButtonClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs text-[#8a817a] transition hover:bg-[#eee8e2] hover:text-[#4a443f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 disabled:cursor-not-allowed disabled:opacity-30";
const topButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d9d1ca] bg-white px-3 text-xs font-medium text-[#57504a] shadow-[0_1px_0_rgba(45,35,28,0.03)] transition hover:border-[#c1b6ad] hover:bg-[#faf7f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30";

type Selection = "profile" | "layout" | string;
type Notice = { text: string; tone: "neutral" | "error" } | null;

const saveLabels: Record<SaveState, string> = {
  idle: "准备就绪",
  dirty: "有未保存修改",
  saving: "正在保存…",
  saved: "已自动保存",
  error: "保存失败",
};

function SectionMark({ type }: { type: EditorSection["type"] }) {
  const marks: Record<EditorSection["type"], string> = {
    summary: "简",
    work: "职",
    education: "学",
    project: "项",
    skills: "技",
    awards: "奖",
    custom: "自",
  };
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eee8e2] text-[11px] font-semibold text-[#756c65]"
    >
      {marks[type]}
    </span>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  const dotClass =
    state === "saving"
      ? "animate-pulse bg-[#b67b34]"
      : state === "saved" || state === "idle"
        ? "bg-[#58816d]"
        : state === "error"
          ? "bg-[#b94c3d]"
          : "bg-[#b67b34]";
  return (
    <span
      aria-live="polite"
      className="inline-flex items-center gap-2 whitespace-nowrap text-[11px] text-[#7c746e]"
      role="status"
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {saveLabels[state]}
    </span>
  );
}

function downloadJson(value: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function ResumeEditorClient({
  mode,
  initialDocument,
  initialAvatarDataUrl,
  onPersist,
  onAvatarPersist,
  onBack,
}: ResumeEditorClientProps) {
  const [document, setDocument] = useState<EditorDocument>(() =>
    coerceEditorDocument({
      ...(initialDocument as unknown as Record<string, unknown>),
      avatarDataUrl: initialAvatarDataUrl ?? null,
    }),
  );
  const [selection, setSelection] = useState<Selection>("profile");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [notice, setNotice] = useState<Notice>(null);
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documentRef = useRef(document);
  const initialIdRef = useRef(document.id);
  const persistedFingerprintRef = useRef(editableFingerprint(document));
  const persistedAvatarRef = useRef<string | null>(initialAvatarDataUrl ?? null);
  const persistSequenceRef = useRef(0);
  const persistInFlightRef = useRef<Promise<boolean> | null>(null);
  const persistNowRef = useRef<(() => Promise<boolean>) | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    documentRef.current = document;
  }, [document]);

  useEffect(() => {
    const incoming = coerceEditorDocument({
      ...(initialDocument as unknown as Record<string, unknown>),
      avatarDataUrl: initialAvatarDataUrl ?? null,
    });
    if (incoming.id === initialIdRef.current) {
      if (
        initialAvatarDataUrl !== undefined &&
        initialAvatarDataUrl !== persistedAvatarRef.current &&
        saveState !== "dirty" &&
        saveState !== "saving"
      ) {
        const next = {
          ...documentRef.current,
          hasAvatar: Boolean(initialAvatarDataUrl),
          avatarDataUrl: initialAvatarDataUrl,
        };
        documentRef.current = next;
        persistedAvatarRef.current = initialAvatarDataUrl;
        persistedFingerprintRef.current = editableFingerprint(next);
        setDocument(next);
      }
      return;
    }
    initialIdRef.current = incoming.id;
    documentRef.current = incoming;
    persistedFingerprintRef.current = editableFingerprint(incoming);
    persistedAvatarRef.current = initialAvatarDataUrl ?? null;
    setDocument(incoming);
    setSelection("profile");
    setSaveState("idle");
  }, [initialAvatarDataUrl, initialDocument, saveState]);

  const showNotice = useCallback(
    (text: string, tone: "neutral" | "error" = "neutral") => {
      setNotice({ text, tone });
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => setNotice(null), 3200);
    },
    [],
  );

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    },
    [],
  );

  const commit = useCallback((next: EditorDocument) => {
    const changed: EditorDocument = {
      ...next,
      status: "draft",
      updatedAt: new Date().toISOString(),
    };
    documentRef.current = changed;
    setDocument(changed);
    setSaveState("dirty");
  }, []);

  const updateDocument = useCallback(
    (updater: (current: EditorDocument) => EditorDocument) => {
      commit(updater(documentRef.current));
    },
    [commit],
  );

  const performPersist = useCallback(async () => {
    const target = documentRef.current;
    const fingerprint = editableFingerprint(target);
    if (fingerprint === persistedFingerprintRef.current) {
      setSaveState("saved");
      return true;
    }

    const sequence = ++persistSequenceRef.current;
    setSaveState("saving");
    try {
      let persisted = await onPersist(toResumeDocument(target), target.revision);
      const avatarToPersist = target.hasAvatar ? target.avatarDataUrl ?? null : null;
      if (onAvatarPersist && avatarToPersist !== persistedAvatarRef.current) {
        const avatarPersisted = await onAvatarPersist(avatarToPersist);
        if (avatarPersisted) persisted = avatarPersisted;
        persistedAvatarRef.current = avatarToPersist;
      }
      persistedFingerprintRef.current = fingerprint;

      if (
        persisted &&
        sequence === persistSequenceRef.current &&
        editableFingerprint(documentRef.current) === fingerprint
      ) {
        const normalized = coerceEditorDocument(persisted, target);
        persistedFingerprintRef.current = editableFingerprint(normalized);
        documentRef.current = normalized;
        setDocument(normalized);
      }

      setSaveState(
        editableFingerprint(documentRef.current) === persistedFingerprintRef.current
          ? "saved"
          : "dirty",
      );
      return true;
    } catch (error) {
      console.error("Failed to persist resume", error);
      setSaveState("error");
      showNotice("保存失败，请检查网络后重试。", "error");
      return false;
    }
  }, [onAvatarPersist, onPersist, showNotice]);

  const persistNow = useCallback(async () => {
    const inFlight = persistInFlightRef.current;
    if (inFlight) {
      const result = await inFlight;
      if (
        editableFingerprint(documentRef.current) !==
          persistedFingerprintRef.current &&
        persistNowRef.current
      ) {
        return persistNowRef.current();
      }
      return result;
    }

    const task = performPersist();
    persistInFlightRef.current = task;
    try {
      return await task;
    } finally {
      if (persistInFlightRef.current === task) persistInFlightRef.current = null;
    }
  }, [performPersist]);

  useEffect(() => {
    persistNowRef.current = persistNow;
  }, [persistNow]);

  useEffect(() => {
    const fingerprint = editableFingerprint(document);
    if (fingerprint === persistedFingerprintRef.current) return;
    const timer = setTimeout(() => {
      void persistNow();
    }, 850);
    return () => clearTimeout(timer);
  }, [document, persistNow]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void persistNow();
      } else if (key === "p") {
        event.preventDefault();
        window.print();
      } else if (event.shiftKey && key === "e") {
        event.preventDefault();
        downloadJson(
          createResumeExport(
            toResumeDocument(documentRef.current),
            documentRef.current.hasAvatar
              ? documentRef.current.avatarDataUrl ?? null
              : null,
          ),
          `${safeFileName(documentRef.current.title)}.json`,
        );
        showNotice("JSON 已导出。快捷键：Ctrl/⌘ + Shift + E");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [persistNow, showNotice]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (saveState !== "dirty" && saveState !== "saving" && saveState !== "error") return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [saveState]);

  const activeSection = useMemo(
    () => document.content.sections.find((section) => section.id === selection),
    [document.content.sections, selection],
  );

  const updateSection = useCallback(
    (nextSection: EditorSection) => {
      updateDocument((current) => ({
        ...current,
        content: {
          ...current.content,
          sections: current.content.sections.map((section) =>
            section.id === nextSection.id ? nextSection : section,
          ),
        },
      }));
    },
    [updateDocument],
  );

  const moveSection = useCallback(
    (sectionId: string, direction: -1 | 1) => {
      updateDocument((current) => {
        const index = current.content.sections.findIndex((section) => section.id === sectionId);
        return {
          ...current,
          content: {
            ...current.content,
            sections: moveInArray(current.content.sections, index, index + direction),
          },
        };
      });
    },
    [updateDocument],
  );

  const removeCustomSection = useCallback(
    (sectionId: string) => {
      updateDocument((current) => ({
        ...current,
        content: {
          ...current.content,
          sections: current.content.sections.filter((section) => section.id !== sectionId),
        },
      }));
      setSelection("profile");
      showNotice("自定义板块已删除。", "neutral");
    },
    [showNotice, updateDocument],
  );

  const addCustomSection = useCallback(() => {
    const section = makeSection("custom", "自定义板块");
    updateDocument((current) => ({
      ...current,
      content: {
        ...current.content,
        sections: [...current.content.sections, section],
      },
    }));
    setSelection(section.id);
  }, [updateDocument]);

  const dropSection = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    if (!draggedSectionId || draggedSectionId === targetId) {
      setDraggedSectionId(null);
      return;
    }
    updateDocument((current) => {
      const from = current.content.sections.findIndex(
        (section) => section.id === draggedSectionId,
      );
      const to = current.content.sections.findIndex((section) => section.id === targetId);
      return {
        ...current,
        content: {
          ...current.content,
          sections: moveInArray(current.content.sections, from, to),
        },
      };
    });
    setDraggedSectionId(null);
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showNotice("JSON 文件不能超过 3 MB。", "error");
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const envelope = parseResumeImport(parsed);
      const imported = coerceEditorDocument(
        {
          ...documentRef.current,
          title: envelope.title,
          profileAlignment: envelope.profileAlignment,
          content: envelope.content,
          hasAvatar: Boolean(envelope.avatar),
          avatarDataUrl: envelope.avatar ?? null,
        },
        documentRef.current,
      );
      commit(imported);
      setSelection("profile");
      showNotice("JSON 已导入，内容将在稍后自动保存。", "neutral");
    } catch (error) {
      console.error("Failed to import resume JSON", error);
      showNotice("无法导入：文件不是有效的简历 JSON。", "error");
    }
  };

  const handleExport = () => {
    downloadJson(
      createResumeExport(
        toResumeDocument(document),
        document.hasAvatar ? document.avatarDataUrl ?? null : null,
      ),
      `${safeFileName(document.title)}.json`,
    );
    showNotice("JSON 已导出。", "neutral");
  };

  const handlePrint = () => {
    updateDocument((current) => ({
      ...current,
      exportCount: current.exportCount + 1,
    }));
    window.setTimeout(() => window.print(), 60);
  };

  const handleBack = async () => {
    if (saveState === "dirty" || saveState === "error") await persistNow();
    onBack();
  };

  const editorTitle =
    selection === "profile"
      ? "基本信息"
      : selection === "layout"
        ? "排版设置"
        : activeSection?.title || "编辑内容";
  const editorDescription =
    selection === "profile"
      ? "完善联系方式、求职方向和个人主页。"
      : selection === "layout"
        ? "调整字体、颜色、字号和 A4 页面密度。"
        : activeSection
          ? `编辑${SECTION_LABELS[activeSection.type]}，预览会实时更新。`
          : "从左侧选择一个板块开始编辑。";

  return (
    <div className="resume-editor-shell flex h-[100dvh] min-h-[680px] flex-col overflow-hidden bg-[#f1ede8] text-[#302b27]">
      <style>{`
        .resume-editor-shell * { box-sizing: border-box; }
        .resume-editor-shell summary::-webkit-details-marker { display: none; }
        @media print {
          @page { size: A4; margin: 0; }
          html, body { background: #fff !important; }
          .resume-editor-shell { display: block !important; height: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; }
          .resume-editor-topbar, .editor-structure-pane, .editor-form-pane, .preview-toolbar { display: none !important; }
          .resume-editor-body { display: block !important; overflow: visible !important; }
          .editor-preview-pane { display: block !important; overflow: visible !important; padding: 0 !important; background: #fff !important; }
          .resume-a4-page { width: 210mm !important; max-width: none !important; min-height: 297mm !important; margin: 0 !important; box-shadow: none !important; }
        }
      `}</style>

      <header className="resume-editor-topbar z-20 flex h-[72px] shrink-0 items-center gap-3 border-b border-[#ddd5cd] bg-[#fbfaf8] px-3 shadow-[0_1px_10px_rgba(55,43,34,0.04)] sm:px-5">
        <button
          aria-label="返回简历列表"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ddd5ce] bg-white text-lg text-[#5d5650] transition hover:border-[#c8bdb4] hover:bg-[#f7f3ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30"
          onClick={() => void handleBack()}
          title="返回简历列表"
          type="button"
        >
          ←
        </button>

        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#b85c3f] text-sm font-semibold text-white shadow-[0_4px_12px_rgba(184,92,63,0.24)] sm:flex">
          简
        </div>
        <div className="min-w-[130px] max-w-[310px] flex-1">
          <label className="sr-only" htmlFor="resume-document-title">简历名称</label>
          <input
            className="w-full truncate border-0 bg-transparent p-0 text-sm font-semibold text-[#312c28] outline-none placeholder:text-[#a69e97] focus-visible:ring-0"
            id="resume-document-title"
            maxLength={80}
            onChange={(event) =>
              updateDocument((current) => ({ ...current, title: event.target.value }))
            }
            placeholder="未命名简历"
            value={document.title}
          />
          <div className="mt-0.5 flex items-center gap-2">
            <SaveIndicator state={saveState} />
            <span className="hidden rounded-full bg-[#eee9e4] px-2 py-0.5 text-[10px] font-medium text-[#786f68] md:inline">
              {mode === "cloud" ? "云端" : "本机"}
            </span>
          </div>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2 overflow-x-auto py-2">
          <input
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void handleImport(event)}
            ref={fileInputRef}
            type="file"
          />
          <button
            className={`${topButtonClass} hidden md:inline-flex`}
            onClick={() => fileInputRef.current?.click()}
            title="从 v3 JSON 导入"
            type="button"
          >
            导入 JSON
          </button>
          <button
            className={`${topButtonClass} hidden md:inline-flex`}
            onClick={handleExport}
            title="导出可移植 JSON（Ctrl/⌘ + Shift + E）"
            type="button"
          >
            导出 JSON
          </button>
          <button
            className={topButtonClass}
            onClick={() => void persistNow()}
            title="立即保存（Ctrl/⌘ + S）"
            type="button"
          >
            保存
          </button>
          <button
            className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#b85c3f] px-4 text-xs font-semibold text-white shadow-[0_5px_14px_rgba(164,73,48,0.22)] transition hover:bg-[#a95237] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/35 focus-visible:ring-offset-2"
            onClick={handlePrint}
            title="打印或另存为 PDF（Ctrl/⌘ + P）"
            type="button"
          >
            打印 / PDF
          </button>
        </div>
      </header>

      <div
        aria-label="编辑与预览切换"
        className="flex shrink-0 gap-1 border-b border-[#ddd5cd] bg-[#fbfaf8] px-3 py-2 xl:hidden"
        role="tablist"
      >
        {(["edit", "preview"] as const).map((tab) => (
          <button
            aria-selected={mobileTab === tab}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 ${
              mobileTab === tab
                ? "bg-[#2e2321] text-white"
                : "text-[#57504a] hover:bg-[#eee8e2]"
            }`}
            key={tab}
            onClick={() => setMobileTab(tab)}
            role="tab"
            type="button"
          >
            {tab === "edit" ? "编辑" : "预览"}
          </button>
        ))}
      </div>

      <main className="resume-editor-body grid min-h-0 flex-1 grid-cols-1 overflow-auto xl:grid-cols-[236px_430px_minmax(560px,1fr)] xl:overflow-hidden">
        <aside className={`editor-structure-pane border-b border-[#ddd5cd] bg-[#f8f5f1] xl:border-b-0 xl:border-r xl:overflow-y-auto ${mobileTab === "preview" ? "hidden" : ""} xl:block`}>
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-[#48413c]">简历结构</h2>
              <p className="mt-1 text-[10px] text-[#9b928b]">拖拽或使用箭头调整顺序</p>
            </div>
          </div>

          <nav aria-label="简历编辑板块" className="px-2 pb-4">
            <button
              aria-current={selection === "profile" ? "page" : undefined}
              className={`mb-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 ${
                selection === "profile"
                  ? "bg-white text-[#9e5039] shadow-[0_1px_4px_rgba(55,43,34,0.08)]"
                  : "text-[#5f5852] hover:bg-white/70"
              }`}
              onClick={() => setSelection("profile")}
              type="button"
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-semibold ${
                  selection === "profile" ? "bg-[#f4e7e1]" : "bg-[#eee8e2]"
                }`}
              >
                人
              </span>
              <span className="text-xs font-medium">基本信息</span>
            </button>

            <div className="space-y-1">
              {document.content.sections.map((section, index) => (
                <div
                  className={`group flex items-center gap-1 rounded-xl px-1.5 py-1 transition ${
                    selection === section.id
                      ? "bg-white shadow-[0_1px_4px_rgba(55,43,34,0.08)]"
                      : "hover:bg-white/70"
                  } ${draggedSectionId === section.id ? "opacity-45" : "opacity-100"}`}
                  key={section.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => dropSection(event, section.id)}
                >
                  <span
                    aria-label={`拖动${section.title}`}
                    className="cursor-grab select-none px-0.5 text-sm text-[#b8afa7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 active:cursor-grabbing"
                    draggable
                    onDragEnd={() => setDraggedSectionId(null)}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", section.id);
                      setDraggedSectionId(section.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        moveSection(section.id, -1);
                      } else if (event.key === "ArrowDown") {
                        event.preventDefault();
                        moveSection(section.id, 1);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    title="拖动排序"
                  >
                    ⋮⋮
                  </span>
                  <button
                    aria-current={selection === section.id ? "page" : undefined}
                    className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 ${
                      section.enabled ? "" : "opacity-55"
                    }`}
                    onClick={() => setSelection(section.id)}
                    type="button"
                  >
                    <SectionMark type={section.type} />
                    <span
                      className={`min-w-0 flex-1 truncate text-xs font-medium ${
                        selection === section.id ? "text-[#9e5039]" : "text-[#5f5852]"
                      }`}
                    >
                      {section.title}
                    </span>
                  </button>
                  <div className="hidden items-center group-hover:flex group-focus-within:flex">
                    <button
                      aria-label={`上移${section.title}`}
                      className={iconButtonClass}
                      disabled={index === 0}
                      onClick={() => moveSection(section.id, -1)}
                      title="上移"
                      type="button"
                    >
                      ↑
                    </button>
                    <button
                      aria-label={`下移${section.title}`}
                      className={iconButtonClass}
                      disabled={index === document.content.sections.length - 1}
                      onClick={() => moveSection(section.id, 1)}
                      title="下移"
                      type="button"
                    >
                      ↓
                    </button>
                  </div>
                  <button
                    aria-label={`${section.enabled ? "隐藏" : "显示"}${section.title}`}
                    aria-pressed={section.enabled}
                    className={`${iconButtonClass} h-7 w-7 ${section.enabled ? "text-[#7a716a]" : "text-[#b7aea6]"}`}
                    onClick={() => updateSection({ ...section, enabled: !section.enabled })}
                    title={section.enabled ? "在简历中隐藏" : "在简历中显示"}
                    type="button"
                  >
                    {section.enabled ? "●" : "○"}
                  </button>
                </div>
              ))}
            </div>

            <button
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-[#d3c8bf] px-3 py-2.5 text-xs font-medium text-[#8e5847] transition hover:border-[#b85c3f] hover:bg-[#f7ece7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/25"
              onClick={addCustomSection}
              type="button"
            >
              <span aria-hidden="true" className="text-base leading-none">＋</span>
              添加自定义板块
            </button>

            <div className="my-3 h-px bg-[#e5dfd9]" />
            <button
              aria-current={selection === "layout" ? "page" : undefined}
              className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30 ${
                selection === "layout"
                  ? "bg-white text-[#9e5039] shadow-[0_1px_4px_rgba(55,43,34,0.08)]"
                  : "text-[#5f5852] hover:bg-white/70"
              }`}
              onClick={() => setSelection("layout")}
              type="button"
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-semibold ${
                  selection === "layout" ? "bg-[#f4e7e1]" : "bg-[#eee8e2]"
                }`}
              >
                排
              </span>
              <span className="text-xs font-medium">排版设置</span>
            </button>
          </nav>
        </aside>

        <section className={`editor-form-pane min-h-[620px] bg-[#fffdfb] xl:min-h-0 xl:overflow-y-auto xl:border-r xl:border-[#ddd5cd] ${mobileTab === "preview" ? "hidden" : ""} xl:block`}>
          <div className="sticky top-0 z-10 border-b border-[#eee8e2] bg-[#fffdfb]/95 px-5 py-4 backdrop-blur sm:px-7">
            <h1 className="text-lg font-semibold text-[#332e2a]">{editorTitle}</h1>
            <p className="mt-1 text-xs leading-5 text-[#8d857e]">{editorDescription}</p>
          </div>
          <div className="mx-auto max-w-[620px] px-5 py-5 sm:px-7 sm:py-6">
            {selection === "profile" ? (
              <ProfileForm
                document={document}
                onChange={commit}
                onMessage={showNotice}
              />
            ) : selection === "layout" ? (
              <LayoutForm document={document} onChange={commit} />
            ) : activeSection ? (
              <SectionForm
                onChange={updateSection}
                onDeleteCustom={
                  activeSection.type === "custom"
                    ? () => removeCustomSection(activeSection.id)
                    : undefined
                }
                section={activeSection}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d7cec6] bg-[#faf7f4] p-8 text-center">
                <p className="text-sm font-medium text-[#514a45]">这个板块已不存在</p>
                <button
                  className="mt-3 rounded-lg bg-[#b85c3f] px-3 py-2 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b85c3f]/30"
                  onClick={() => setSelection("profile")}
                  type="button"
                >
                  返回基本信息
                </button>
              </div>
            )}
          </div>
        </section>

        <section className={`editor-preview-pane relative min-h-[760px] overflow-auto bg-[#e7e1db] p-5 sm:p-8 xl:min-h-0 ${mobileTab === "edit" ? "hidden" : ""} xl:block`}>
          <div className="preview-toolbar mx-auto mb-4 flex w-full max-w-[794px] items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-[#5a524c]">实时预览</h2>
              <p className="mt-0.5 text-[10px] text-[#8b827b]">A4 · 210 × 297 mm</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                className={`${topButtonClass} md:hidden`}
                onClick={() => fileInputRef.current?.click()}
                type="button"
              >
                导入
              </button>
              <button
                className={`${topButtonClass} md:hidden`}
                onClick={handleExport}
                type="button"
              >
                导出
              </button>
              <span className="rounded-full border border-[#d4cbc3] bg-white/65 px-2.5 py-1 text-[10px] text-[#746c65]">
                第 1 页
              </span>
            </div>
          </div>
          <ResumePreview document={document} />
        </section>
      </main>

      <div
        aria-live="assertive"
        className={`pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-[0_10px_30px_rgba(43,33,27,0.16)] transition ${
          notice
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0"
        } ${
          notice?.tone === "error"
            ? "border-[#e2b8ad] bg-[#fff3ef] text-[#914633]"
            : "border-[#d9d0c8] bg-white text-[#504943]"
        }`}
        role="status"
      >
        {notice?.text ?? ""}
      </div>
    </div>
  );
}

export default ResumeEditorClient;
