"use client";

import { useRouter } from "next/navigation";
import { ResumeEditorClient } from "@/app/components/editor";
import { cloudResumeStore } from "@/app/lib/cloud-resume-store";
import type { ResumeDocument } from "@/app/lib/resume-model";

async function persistAvatar(resumeId: string, dataUrl: string | null) {
  const url = `/api/resumes/${encodeURIComponent(resumeId)}/avatar`;
  if (dataUrl === null) {
    const response = await fetch(url, { method: "DELETE" });
    if (!response.ok) throw new Error("头像删除失败");
    return;
  }
  const blob = await fetch(dataUrl).then((response) => response.blob());
  const response = await fetch(url, {
    method: "PUT",
    body: blob,
    headers: { "content-type": blob.type },
  });
  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(result?.error ?? "头像上传失败");
  }
}

export function CloudResumeEditorPageClient({
  initialDocument,
}: {
  initialDocument: ResumeDocument;
}) {
  const router = useRouter();
  return (
    <ResumeEditorClient
      initialAvatarDataUrl={
        initialDocument.hasAvatar
          ? `/api/resumes/${encodeURIComponent(initialDocument.id)}/avatar?v=${initialDocument.revision}`
          : null
      }
      initialDocument={initialDocument}
      mode="cloud"
      onAvatarPersist={(dataUrl) => persistAvatar(initialDocument.id, dataUrl)}
      onBack={() => router.push("/console")}
      onPersist={(document, expectedRevision) =>
        cloudResumeStore.save(document, expectedRevision ?? document.revision)
      }
    />
  );
}
