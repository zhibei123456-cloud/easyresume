import type { Metadata } from "next";
import { LocalWorkspaceLazy } from "./workspace-lazy";

export const metadata: Metadata = {
  title: "本地简历工作台",
  description: "无需登录，简历只保存在当前浏览器。",
};

export default function LocalWorkspacePage() {
  return <LocalWorkspaceLazy />;
}
