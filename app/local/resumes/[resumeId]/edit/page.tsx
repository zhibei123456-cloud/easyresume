import type { Metadata } from "next";
import { LocalResumeEditorPageClient } from "./editor-client";

export const metadata: Metadata = { title: "编辑本地简历" };

export default async function LocalResumeEditorPage({
  params,
}: {
  params: Promise<{ resumeId: string }>;
}) {
  const { resumeId } = await params;
  return <LocalResumeEditorPageClient resumeId={resumeId} />;
}
