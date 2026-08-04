"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { ResumeDocument } from "@/app/lib/resume-model";
import { coerceEditorDocument } from "./editor-utils";
import { ResumePreview } from "./ResumePreview";

export function PrintResumeClient({
  document,
  avatarDataUrl,
  backHref,
}: {
  document: ResumeDocument;
  avatarDataUrl?: string | null;
  backHref: string;
}) {
  const router = useRouter();
  const previewDocument = useMemo(
    () => coerceEditorDocument({ ...document, avatarDataUrl }),
    [avatarDataUrl, document],
  );

  return (
    <main className="min-h-screen bg-[#eee9e4] px-4 pb-16 pt-24 print:bg-white print:p-0">
      <div
        className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b border-[#ded6cf] bg-[#fbfaf8]/95 px-4 shadow-sm backdrop-blur sm:px-8 print:hidden"
        data-no-print="true"
      >
        <button
          className="rounded-xl border border-[#d9d1ca] bg-white px-4 py-2 text-sm font-medium hover:bg-[#f7f3ef]"
          onClick={() => router.push(backHref)}
          type="button"
        >
          ← 返回编辑器
        </button>
        <div className="hidden text-center sm:block">
          <p className="text-sm font-semibold">打印预览</p>
          <p className="text-[11px] text-[#817872]">请选择“另存为 PDF”获得电子版</p>
        </div>
        <button
          className="rounded-xl bg-[#b43b28] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9d321f]"
          onClick={() => window.print()}
          type="button"
        >
          打印 / PDF
        </button>
      </div>
      <div className="mx-auto w-full max-w-[794px]" data-print-root="true">
        <ResumePreview document={previewDocument} />
      </div>
    </main>
  );
}
