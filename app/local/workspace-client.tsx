"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResumeWorkspaceClient } from "@/app/components/workspace";
import {
  LOCAL_RESUME_LIMIT,
  localResumeStore,
} from "@/app/lib/local-resume-store";
import type { ResumeDocument, ResumeStatus } from "@/app/lib/resume-model";

export function LocalWorkspacePageClient() {
  const router = useRouter();
  const [resumes, setResumes] = useState<ResumeDocument[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setResumes(await localResumeStore.listDocuments());
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "无法读取浏览器中的简历，请检查隐私设置。",
      );
      setResumes([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    const unsubscribe = localResumeStore.subscribe(() => void reload());
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [reload]);

  if (resumes === null) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fbf7f2] px-5">
        <div className="text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-[#b43b28] font-semibold text-white">简</span>
          <p className="mt-4 text-sm text-[#786b67]">正在打开本地工作台…</p>
        </div>
      </main>
    );
  }

  return (
    <>
      {error && (
        <div
          className="fixed inset-x-4 top-3 z-[80] mx-auto max-w-xl rounded-xl border border-[#e6c4bb] bg-[#fff8f5] px-4 py-3 text-sm text-[#8f2d1e] shadow-lg"
          role="alert"
        >
          {error}
        </div>
      )}
      <ResumeWorkspaceClient
        homeHref="/"
        initialResumes={resumes}
        maxResumes={LOCAL_RESUME_LIMIT}
        mode="local"
        onCreate={(title) => localResumeStore.create(title)}
        onDelete={async (resume) => {
          await localResumeStore.delete(resume.id);
          return true;
        }}
        onDuplicate={(resume) => localResumeStore.copy(resume.id)}
        onImportJSON={(payload) => localResumeStore.import(payload)}
        onOpen={(resume) => router.push(`/local/resumes/${resume.id}/edit`)}
        onRename={(resume, title) =>
          localResumeStore.rename(resume.id, title, resume.revision)
        }
        onStatusChange={(resume, status: ResumeStatus) =>
          localResumeStore.save({ ...resume, status }, resume.revision)
        }
      />
    </>
  );
}
