import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { getCloudResume } from "@/db/resume-store";
import { CloudResumeEditorPageClient } from "./editor-client";

export const metadata: Metadata = { title: "编辑云端简历" };

export default async function CloudResumeEditorPage({
  params,
}: {
  params: Promise<{ resumeId: string }>;
}) {
  const { resumeId } = await params;
  const user = await requireChatGPTUser(`/resumes/${resumeId}/edit`);
  const resume = await getCloudResume(user.userId, resumeId);
  if (!resume) notFound();
  return <CloudResumeEditorPageClient initialDocument={resume} />;
}
