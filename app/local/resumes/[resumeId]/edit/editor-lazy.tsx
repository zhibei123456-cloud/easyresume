"use client";

import dynamic from "next/dynamic";

// 编辑器是全应用最重的组件树，SSR 会触发 Workers 免费档 CPU 超限
// （error 1101）。改为纯客户端渲染。
const LocalResumeEditorPageClient = dynamic(
  () => import("./editor-client").then((m) => m.LocalResumeEditorPageClient),
  {
    ssr: false,
    loading: () => (
      <main className="grid min-h-screen place-items-center text-sm text-[#786b67]">
        正在加载编辑器…
      </main>
    ),
  },
);

export function LocalResumeEditorLazy({ resumeId }: { resumeId: string }) {
  return <LocalResumeEditorPageClient resumeId={resumeId} />;
}
