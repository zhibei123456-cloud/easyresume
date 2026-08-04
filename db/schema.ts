import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const resumes = sqliteTable(
  "resumes",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    title: text("title").notNull(),
    status: text("status").notNull().default("draft"),
    revision: integer("revision").notNull().default(1),
    contentVersion: integer("content_version").notNull().default(3),
    contentJson: text("content_json").notNull(),
    profileAlignment: text("profile_alignment").notNull().default("left"),
    hasAvatar: integer("has_avatar", { mode: "boolean" })
      .notNull()
      .default(false),
    avatarKey: text("avatar_key"),
    exportCount: integer("export_count").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("resumes_owner_updated_idx").on(table.ownerId, table.updatedAt),
    index("resumes_owner_status_idx").on(table.ownerId, table.status),
  ],
);

export type ResumeRow = typeof resumes.$inferSelect;
export type NewResumeRow = typeof resumes.$inferInsert;
