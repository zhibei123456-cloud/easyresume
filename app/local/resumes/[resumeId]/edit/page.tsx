import type { Metadata } from "next";
import { LocalResumeEditorLazy } from "./editor-lazy";

export const metadata: Metadata = { title: "编辑本地简历" };

export default async function LocalResumeEditorPage({
  params,
}: {
  params: Promise<{ resumeId: string }>;
}) {
  const { resumeId } = await params;
  return <LocalResumeEditorLazy resumeId={resumeId} />;
}
