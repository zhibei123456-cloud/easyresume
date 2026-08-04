"use client";

import dynamic from "next/dynamic";

// 工作台组件树很大，服务端渲染在 Cloudflare Workers 免费档会触发
// CPU 超限（error 1101）。改为纯客户端渲染，服务端只下发这个轻壳。
const LocalWorkspacePageClient = dynamic(
  () => import("./workspace-client").then((m) => m.LocalWorkspacePageClient),
  {
    ssr: false,
    loading: () => (
      <main className="grid min-h-screen place-items-center bg-[#fbf7f2] px-5">
        <div className="text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-[#b43b28] font-semibold text-white">
            简
          </span>
          <p className="mt-4 text-sm text-[#786b67]">正在打开本地工作台…</p>
        </div>
      </main>
    ),
  },
);

export function LocalWorkspaceLazy() {
  return <LocalWorkspacePageClient />;
}
