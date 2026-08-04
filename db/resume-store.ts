import { env } from "cloudflare:workers";
import type { ResumeDocument } from "@/app/lib/resume-model";

type D1Row = {
  id: string;
  title: string;
  status: "draft" | "completed";
  revision: number;
  content_version: number;
  content_json: string;
  profile_alignment: "left" | "center" | "right";
  has_avatar: number;
  avatar_key: string | null;
  export_count: number;
  created_at: string;
  updated_at: string;
};

let schemaPromise: Promise<void> | null = null;

function database(): D1Database {
  if (!env.DB) throw new Error("云端简历数据库暂不可用");
  return env.DB;
}

export function avatarBucket(): R2Bucket {
  if (!env.AVATARS) throw new Error("头像存储暂不可用");
  return env.AVATARS;
}

export async function ensureResumeSchema(): Promise<void> {
  if (!schemaPromise) {
    const db = database();
    schemaPromise = db
      .batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS resumes (
          id TEXT PRIMARY KEY,
          owner_id TEXT NOT NULL,
          title TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          revision INTEGER NOT NULL DEFAULT 1,
          content_version INTEGER NOT NULL DEFAULT 3,
          content_json TEXT NOT NULL,
          profile_alignment TEXT NOT NULL DEFAULT 'left',
          has_avatar INTEGER NOT NULL DEFAULT 0,
          avatar_key TEXT,
          export_count INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`),
        db.prepare(
          "CREATE INDEX IF NOT EXISTS resumes_owner_updated_idx ON resumes(owner_id, updated_at DESC)",
        ),
        db.prepare(
          "CREATE INDEX IF NOT EXISTS resumes_owner_status_idx ON resumes(owner_id, status)",
        ),
      ])
      .then(() => undefined)
      .catch((error) => {
        schemaPromise = null;
        throw error;
      });
  }
  return schemaPromise!;
}

function mapRow(row: D1Row): ResumeDocument {
  const content = JSON.parse(row.content_json) as ResumeDocument["content"];
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    revision: row.revision,
    contentVersion: 3,
    content,
    profileAlignment: row.profile_alignment,
    hasAvatar: Boolean(row.has_avatar),
    exportCount: row.export_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listCloudResumes(ownerId: string): Promise<ResumeDocument[]> {
  await ensureResumeSchema();
  const result = await database()
    .prepare(
      `SELECT id, title, status, revision, content_version, content_json,
        profile_alignment, has_avatar, avatar_key, export_count, created_at, updated_at
       FROM resumes WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 100`,
    )
    .bind(ownerId)
    .all<D1Row>();
  return result.results.map(mapRow);
}

export async function getCloudResume(
  ownerId: string,
  resumeId: string,
): Promise<ResumeDocument | null> {
  await ensureResumeSchema();
  const row = await database()
    .prepare(
      `SELECT id, title, status, revision, content_version, content_json,
        profile_alignment, has_avatar, avatar_key, export_count, created_at, updated_at
       FROM resumes WHERE owner_id = ? AND id = ? LIMIT 1`,
    )
    .bind(ownerId, resumeId)
    .first<D1Row>();
  return row ? mapRow(row) : null;
}

export async function insertCloudResume(
  ownerId: string,
  document: ResumeDocument,
): Promise<ResumeDocument> {
  await ensureResumeSchema();
  await database()
    .prepare(
      `INSERT INTO resumes (
        id, owner_id, title, status, revision, content_version, content_json,
        profile_alignment, has_avatar, export_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 3, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      document.id,
      ownerId,
      document.title,
      document.status,
      document.revision,
      JSON.stringify(document.content),
      document.profileAlignment,
      document.hasAvatar ? 1 : 0,
      document.exportCount,
      document.createdAt,
      document.updatedAt,
    )
    .run();
  return document;
}

export async function updateCloudResume(
  ownerId: string,
  document: ResumeDocument,
  expectedRevision: number,
): Promise<ResumeDocument | "conflict" | null> {
  await ensureResumeSchema();
  const nextRevision = expectedRevision + 1;
  const updatedAt = new Date().toISOString();
  const result = await database()
    .prepare(
      `UPDATE resumes SET title = ?, status = ?, revision = ?, content_version = 3,
        content_json = ?, profile_alignment = ?, has_avatar = ?, export_count = ?, updated_at = ?
       WHERE owner_id = ? AND id = ? AND revision = ?`,
    )
    .bind(
      document.title,
      document.status,
      nextRevision,
      JSON.stringify(document.content),
      document.profileAlignment,
      document.hasAvatar ? 1 : 0,
      document.exportCount,
      updatedAt,
      ownerId,
      document.id,
      expectedRevision,
    )
    .run();
  if ((result.meta.changes ?? 0) > 0) {
    return { ...document, revision: nextRevision, updatedAt };
  }
  const existing = await getCloudResume(ownerId, document.id);
  return existing ? "conflict" : null;
}

export async function deleteCloudResume(
  ownerId: string,
  resumeId: string,
): Promise<{ deleted: boolean; avatarKey: string | null }> {
  await ensureResumeSchema();
  const existing = await database()
    .prepare("SELECT avatar_key FROM resumes WHERE owner_id = ? AND id = ?")
    .bind(ownerId, resumeId)
    .first<{ avatar_key: string | null }>();
  if (!existing) return { deleted: false, avatarKey: null };
  const result = await database()
    .prepare("DELETE FROM resumes WHERE owner_id = ? AND id = ?")
    .bind(ownerId, resumeId)
    .run();
  return {
    deleted: (result.meta.changes ?? 0) > 0,
    avatarKey: existing.avatar_key,
  };
}

export async function getAvatarKey(
  ownerId: string,
  resumeId: string,
): Promise<string | null> {
  await ensureResumeSchema();
  const row = await database()
    .prepare("SELECT avatar_key FROM resumes WHERE owner_id = ? AND id = ?")
    .bind(ownerId, resumeId)
    .first<{ avatar_key: string | null }>();
  return row?.avatar_key ?? null;
}

export async function setAvatarKey(
  ownerId: string,
  resumeId: string,
  avatarKey: string | null,
): Promise<boolean> {
  await ensureResumeSchema();
  const result = await database()
    .prepare(
      "UPDATE resumes SET avatar_key = ?, has_avatar = ?, updated_at = ? WHERE owner_id = ? AND id = ?",
    )
    .bind(avatarKey, avatarKey ? 1 : 0, new Date().toISOString(), ownerId, resumeId)
    .run();
  return (result.meta.changes ?? 0) > 0;
}
