import type { Metadata } from "next";
import { LocalWorkspacePageClient } from "./workspace-client";

export const metadata: Metadata = {
  title: "本地简历工作台",
  description: "无需登录，简历只保存在当前浏览器。",
};

export default function LocalWorkspacePage() {
  return <LocalWorkspacePageClient />;
}
