import { NextResponse } from "next/server";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import type { ResumeDocument } from "@/app/lib/resume-model";
import {
  avatarBucket,
  deleteCloudResume,
  getCloudResume,
  updateCloudResume,
} from "@/db/resume-store";

export const runtime = "edge";

type RouteContext = { params: Promise<{ resumeId: string }> };

function unauthorised() {
  return NextResponse.json({ error: "请先登录" }, { status: 401 });
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) return unauthorised();
  const { resumeId } = await context.params;
  const resume = await getCloudResume(user.userId, resumeId);
  if (!resume) {
    return NextResponse.json({ error: "没有找到这份简历" }, { status: 404 });
  }
  return NextResponse.json({ resume });
}

export async function PUT(request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) return unauthorised();
  const { resumeId } = await context.params;

  let body: { document?: ResumeDocument; expectedRevision?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "提交内容不是有效 JSON" }, { status: 400 });
  }
  if (
    !body.document ||
    body.document.id !== resumeId ||
    body.document.contentVersion !== 3 ||
    typeof body.expectedRevision !== "number"
  ) {
    return NextResponse.json({ error: "简历数据格式不完整" }, { status: 400 });
  }

  const result = await updateCloudResume(
    user.userId,
    body.document,
    body.expectedRevision,
  );
  if (result === "conflict") {
    const latest = await getCloudResume(user.userId, resumeId);
    return NextResponse.json(
      { error: "这份简历已在其他页面更新", latest },
      { status: 409 },
    );
  }
  if (!result) {
    return NextResponse.json({ error: "没有找到这份简历" }, { status: 404 });
  }
  return NextResponse.json({ resume: result });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) return unauthorised();
  const { resumeId } = await context.params;
  const result = await deleteCloudResume(user.userId, resumeId);
  if (!result.deleted) {
    return NextResponse.json({ error: "没有找到这份简历" }, { status: 404 });
  }
  if (result.avatarKey) await avatarBucket().delete(result.avatarKey);
  return NextResponse.json({ ok: true });
}
