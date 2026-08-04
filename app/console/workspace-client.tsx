"use client";

import { useRouter } from "next/navigation";
import { ResumeWorkspaceClient } from "@/app/components/workspace";
import { cloudResumeStore } from "@/app/lib/cloud-resume-store";
import {
  cloneResumeDocument,
  copyResumeTitle,
  createResumeDocument,
  parseResumeImport,
  type ResumeDocument,
  type ResumeStatus,
} from "@/app/lib/resume-model";

export function CloudWorkspacePageClient({
  initialResumes,
  userName,
}: {
  initialResumes: ResumeDocument[];
  userName: string;
}) {
  const router = useRouter();

  return (
    <ResumeWorkspaceClient
      homeHref="/"
      initialResumes={initialResumes}
      logoutHref="/signout-with-chatgpt?return_to=%2F"
      maxResumes={100}
      mode="cloud"
      onCreate={(title) => cloudResumeStore.create(createResumeDocument(title))}
      onDelete={async (resume) => {
        await cloudResumeStore.remove(resume.id);
        return true;
      }}
      onDuplicate={(resume) => {
        const fresh = createResumeDocument(copyResumeTitle(resume.title));
        const source = cloneResumeDocument(resume);
        return cloudResumeStore.create({
          ...fresh,
          content: source.content,
          profileAlignment: source.profileAlignment,
          hasAvatar: false,
        });
      }}
      onImportJSON={(payload) => {
        const imported = parseResumeImport(payload);
        return cloudResumeStore.create({
          ...createResumeDocument(imported.title),
          content: imported.content,
          profileAlignment: imported.profileAlignment,
          hasAvatar: false,
        });
      }}
      onOpen={(resume) => router.push(`/resumes/${resume.id}/edit`)}
      onRename={(resume, title) =>
        cloudResumeStore.save(
          { ...resume, title, updatedAt: new Date().toISOString() },
          resume.revision,
        )
      }
      onStatusChange={(resume, status: ResumeStatus) =>
        cloudResumeStore.save(
          { ...resume, status, updatedAt: new Date().toISOString() },
          resume.revision,
        )
      }
      userName={userName}
    />
  );
}
