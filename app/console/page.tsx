import type { Metadata } from "next";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { listCloudResumes } from "@/db/resume-store";
import { CloudWorkspacePageClient } from "./workspace-client";

export const metadata: Metadata = { title: "云端简历工作台" };

export default async function CloudWorkspacePage() {
  const user = await requireChatGPTUser("/console");
  const resumes = await listCloudResumes(user.userId);
  return (
    <CloudWorkspacePageClient
      initialResumes={resumes}
      userName={user.displayName}
    />
  );
}
