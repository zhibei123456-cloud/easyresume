import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { PrintResumeClient } from "@/app/components/editor";
import { getCloudResume } from "@/db/resume-store";

export const metadata: Metadata = { title: "打印简历" };

export default async function PrintCloudResumePage({
  params,
}: {
  params: Promise<{ resumeId: string }>;
}) {
  const { resumeId } = await params;
  const user = await requireChatGPTUser(`/print/resumes/${resumeId}`);
  const resume = await getCloudResume(user.userId, resumeId);
  if (!resume) notFound();
  return (
    <PrintResumeClient
      avatarDataUrl={
        resume.hasAvatar
          ? `/api/resumes/${encodeURIComponent(resume.id)}/avatar?v=${resume.revision}`
          : null
      }
      backHref={`/resumes/${resume.id}/edit`}
      document={resume}
    />
  );
}
