import { NextResponse } from "next/server";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import {
  avatarBucket,
  getAvatarKey,
  getCloudResume,
  setAvatarKey,
} from "@/db/resume-store";

export const runtime = "edge";
type RouteContext = { params: Promise<{ resumeId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) return new Response("请先登录", { status: 401 });
  const { resumeId } = await context.params;
  const key = await getAvatarKey(user.userId, resumeId);
  if (!key) return new Response("头像不存在", { status: 404 });
  const object = await avatarBucket().get(key);
  if (!object) return new Response("头像不存在", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "private, max-age=3600");
  return new Response(object.body, { headers });
}

export async function PUT(request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { resumeId } = await context.params;
  if (!(await getCloudResume(user.userId, resumeId))) {
    return NextResponse.json({ error: "没有找到这份简历" }, { status: 404 });
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^image\/(png|jpe?g|webp)$/i.test(contentType)) {
    return NextResponse.json(
      { error: "仅支持 PNG、JPEG 或 WebP 图片" },
      { status: 415 },
    );
  }
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > 3 * 1024 * 1024) {
    return NextResponse.json({ error: "头像不能超过 3 MB" }, { status: 413 });
  }
  const oldKey = await getAvatarKey(user.userId, resumeId);
  const key = `users/${user.userId}/resumes/${resumeId}/${crypto.randomUUID()}`;
  await avatarBucket().put(key, bytes, { httpMetadata: { contentType } });
  await setAvatarKey(user.userId, resumeId, key);
  if (oldKey) await avatarBucket().delete(oldKey);
  return NextResponse.json({
    url: `/api/resumes/${encodeURIComponent(resumeId)}/avatar?v=${Date.now()}`,
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getChatGPTUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const { resumeId } = await context.params;
  const key = await getAvatarKey(user.userId, resumeId);
  if (!key) return NextResponse.json({ ok: true });
  await avatarBucket().delete(key);
  await setAvatarKey(user.userId, resumeId, null);
  return NextResponse.json({ ok: true });
}
