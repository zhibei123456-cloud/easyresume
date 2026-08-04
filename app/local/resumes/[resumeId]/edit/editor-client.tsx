"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResumeEditorClient } from "@/app/components/editor";
import {
  blobToDataUrl,
  localResumeStore,
} from "@/app/lib/local-resume-store";
import type { ResumeDocument } from "@/app/lib/resume-model";

type LoadedResume = { document: ResumeDocument; avatarDataUrl: string | null };

export function LocalResumeEditorPageClient({ resumeId }: { resumeId: string }) {
  const router = useRouter();
  const [loaded, setLoaded] = useState<LoadedResume | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void localResumeStore
      .getWithAvatar(resumeId)
      .then(async ({ document, avatar }) => ({
        document,
        avatarDataUrl: avatar ? await blobToDataUrl(avatar) : null,
      }))
      .then((value) => {
        if (active) setLoaded(value);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "无法打开这份简历");
        }
      });
    return () => {
      active = false;
    };
  }, [resumeId]);

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p className="text-4xl">⌁</p>
          <h1 className="mt-4 text-2xl font-semibold">无法打开这份简历</h1>
          <p className="mt-3 text-sm text-[#786b67]">{error}</p>
          <Link className="mt-7 inline-flex rounded-full bg-[#2e2321] px-5 py-2.5 text-sm font-semibold text-white" href="/local">
            返回工作台
          </Link>
        </div>
      </main>
    );
  }

  if (!loaded) {
    return <main className="grid min-h-screen place-items-center text-sm text-[#786b67]">正在加载编辑器…</main>;
  }

  return (
    <ResumeEditorClient
      initialAvatarDataUrl={loaded.avatarDataUrl}
      initialDocument={loaded.document}
      mode="local"
      onAvatarPersist={(dataUrl) =>
        localResumeStore.setAvatarDataUrl(resumeId, dataUrl)
      }
      onBack={() => router.push("/local")}
      onPersist={(document, expectedRevision) =>
        localResumeStore.save(document, expectedRevision ?? document.revision)
      }
    />
  );
}
