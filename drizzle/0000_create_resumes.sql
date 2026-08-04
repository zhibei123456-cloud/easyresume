CREATE TABLE `resumes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`content_version` integer DEFAULT 3 NOT NULL,
	`content_json` text NOT NULL,
	`profile_alignment` text DEFAULT 'left' NOT NULL,
	`has_avatar` integer DEFAULT false NOT NULL,
	`avatar_key` text,
	`export_count` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `resumes_owner_updated_idx` ON `resumes` (`owner_id`,`updated_at`);
--> statement-breakpoint
CREATE INDEX `resumes_owner_status_idx` ON `resumes` (`owner_id`,`status`);
