import { NextResponse } from "next/server";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import type { ResumeDocument } from "@/app/lib/resume-model";
import { insertCloudResume, listCloudResumes } from "@/db/resume-store";

export const runtime = "edge";

function unauthorised() {
  return NextResponse.json({ error: "请先登录" }, { status: 401 });
}

function looksLikeResume(value: unknown): value is ResumeDocument {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ResumeDocument>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    item.contentVersion === 3 &&
    Boolean(item.content) &&
    (item.status === "draft" || item.status === "completed")
  );
}

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return unauthorised();
  const resumes = await listCloudResumes(user.userId);
  return NextResponse.json({ resumes });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return unauthorised();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "提交内容不是有效 JSON" }, { status: 400 });
  }
  const document = (payload as { document?: unknown })?.document;
  if (!looksLikeResume(document)) {
    return NextResponse.json({ error: "简历数据格式不完整" }, { status: 400 });
  }

  const existing = await listCloudResumes(user.userId);
  if (existing.length >= 100) {
    return NextResponse.json(
      { error: "云端工作台最多保存 100 份简历" },
      { status: 409 },
    );
  }
  if (existing.some((item) => item.id === document.id)) {
    return NextResponse.json({ error: "简历编号已存在" }, { status: 409 });
  }

  const saved = await insertCloudResume(user.userId, document);
  return NextResponse.json({ resume: saved }, { status: 201 });
}
