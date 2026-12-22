CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`seo` text DEFAULT '{}' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categories_slug_unique` ON `categories` (`slug`);--> statement-breakpoint
CREATE TABLE `media` (
	`id` text PRIMARY KEY NOT NULL,
	`storage_path` text NOT NULL,
	`public_url` text NOT NULL,
	`original_filename` text NOT NULL,
	`mime_type` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`byte_size` integer NOT NULL,
	`sha256` text,
	`processing_version` integer DEFAULT 0 NOT NULL,
	`alt_text` text DEFAULT '' NOT NULL,
	`caption` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "media_mime_type_check" CHECK("media"."mime_type" in ('image/jpeg','image/png','image/webp')),
	CONSTRAINT "media_width_check" CHECK("media"."width" > 0 and "media"."width" <= 12000),
	CONSTRAINT "media_height_check" CHECK("media"."height" > 0 and "media"."height" <= 12000),
	CONSTRAINT "media_pixel_count_check" CHECK("media"."width" * "media"."height" <= 40000000),
	CONSTRAINT "media_byte_size_check" CHECK("media"."byte_size" > 0 and "media"."byte_size" <= 10485760),
	CONSTRAINT "media_processing_version_check" CHECK("media"."processing_version" in (0, 1)),
	CONSTRAINT "media_sha256_check" CHECK("media"."processing_version" = 0 or ("media"."sha256" is not null and length("media"."sha256") = 64 and "media"."sha256" not glob '*[^a-f0-9]*'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_storage_path_unique` ON `media` (`storage_path`);--> statement-breakpoint
CREATE TABLE `owners` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`display_name` text DEFAULT 'SoloCalculator' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `owners_email_unique` ON `owners` (`email`);--> statement-breakpoint
CREATE TABLE `page_seo` (
	`id` text PRIMARY KEY NOT NULL,
	`page_key` text NOT NULL,
	`pathname` text NOT NULL,
	`browser_title` text DEFAULT '' NOT NULL,
	`meta_description` text DEFAULT '' NOT NULL,
	`introduction_html` text DEFAULT '' NOT NULL,
	`supporting_sections` text DEFAULT '[]' NOT NULL,
	`canonical_url` text DEFAULT '' NOT NULL,
	`breadcrumb_label` text DEFAULT '' NOT NULL,
	`no_index` integer DEFAULT false NOT NULL,
	`no_follow` integer DEFAULT false NOT NULL,
	`include_in_sitemap` integer DEFAULT true NOT NULL,
	`sitemap_priority` text DEFAULT '0.8' NOT NULL,
	`change_frequency` text DEFAULT 'monthly' NOT NULL,
	`open_graph` text DEFAULT '{}' NOT NULL,
	`x_card` text DEFAULT '{}' NOT NULL,
	`keywords` text DEFAULT '[]' NOT NULL,
	`schema_config` text DEFAULT '{}' NOT NULL,
	`faq_items` text DEFAULT '[]' NOT NULL,
	`related_page_keys` text DEFAULT '[]' NOT NULL,
	`related_post_ids` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `page_seo_page_key_unique` ON `page_seo` (`page_key`);--> statement-breakpoint
CREATE UNIQUE INDEX `page_seo_pathname_unique` ON `page_seo` (`pathname`);--> statement-breakpoint
CREATE TABLE `post_categories` (
	`post_id` text NOT NULL,
	`category_id` text NOT NULL,
	PRIMARY KEY(`post_id`, `category_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `post_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`revision` integer NOT NULL,
	`title` text NOT NULL,
	`slug` text NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`sanitized_html` text NOT NULL,
	`author_display_name` text NOT NULL,
	`featured_image_id` text,
	`social_image_id` text,
	`seo` text DEFAULT '{}' NOT NULL,
	`related_page_keys` text DEFAULT '[]' NOT NULL,
	`related_post_ids` text DEFAULT '[]' NOT NULL,
	`published_at` integer NOT NULL,
	`is_current` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`featured_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`social_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "post_revisions_revision_check" CHECK("post_revisions"."revision" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `post_revisions_current_unique` ON `post_revisions` (`post_id`) WHERE "post_revisions"."is_current";--> statement-breakpoint
CREATE UNIQUE INDEX `post_revisions_current_slug_unique` ON `post_revisions` (lower("slug")) WHERE "post_revisions"."is_current";--> statement-breakpoint
CREATE UNIQUE INDEX `post_revisions_post_revision_unique` ON `post_revisions` (`post_id`,`revision`);--> statement-breakpoint
CREATE TABLE `post_tags` (
	`post_id` text NOT NULL,
	`tag_id` text NOT NULL,
	PRIMARY KEY(`post_id`, `tag_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`slug` text NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`editor_document` text DEFAULT '{"type":"doc","content":[]}' NOT NULL,
	`sanitized_html` text DEFAULT '' NOT NULL,
	`source_html` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`featured_image_id` text,
	`social_image_id` text,
	`author_display_name` text DEFAULT 'SoloCalculator' NOT NULL,
	`seo` text DEFAULT '{}' NOT NULL,
	`related_page_keys` text DEFAULT '[]' NOT NULL,
	`related_post_ids` text DEFAULT '[]' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`scheduled_at` integer,
	`published_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`featured_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`social_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "posts_slug_check" CHECK("posts"."slug" = lower("posts"."slug") and length("posts"."slug") > 0 and "posts"."slug" not glob '*[^a-z0-9-]*' and "posts"."slug" not like '%--%' and trim("posts"."slug", '-') = "posts"."slug"),
	CONSTRAINT "posts_version_check" CHECK("posts"."version" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `posts_slug_unique` ON `posts` (lower("slug"));--> statement-breakpoint
CREATE INDEX `posts_publication_index` ON `posts` (`status`,`published_at`);--> statement-breakpoint
CREATE TABLE `redirect_history` (
	`id` text PRIMARY KEY NOT NULL,
	`redirect_id` text,
	`previous_value` text NOT NULL,
	`changed_at` integer NOT NULL,
	FOREIGN KEY (`redirect_id`) REFERENCES `redirects`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `redirects` (
	`id` text PRIMARY KEY NOT NULL,
	`source_path` text NOT NULL,
	`destination` text NOT NULL,
	`status_code` integer NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `redirects_source_path_unique` ON `redirects` (`source_path`);--> statement-breakpoint
CREATE TABLE `security_events` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text,
	`event_type` text NOT NULL,
	`reason_code` text NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `owners`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `security_events_created_index` ON `security_events` (`created_at`);--> statement-breakpoint
CREATE TABLE `seo_audit_results` (
	`id` text PRIMARY KEY NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`issues` text DEFAULT '[]' NOT NULL,
	`checked_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `seo_audit_resource_unique` ON `seo_audit_results` (`resource_type`,`resource_id`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `owners`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_unique` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_owner_index` ON `sessions` (`owner_id`);--> statement-breakpoint
CREATE TABLE `site_settings` (
	`id` integer PRIMARY KEY DEFAULT true NOT NULL,
	`site_name` text DEFAULT 'SoloCalculator' NOT NULL,
	`title_template` text DEFAULT '%s | SoloCalculator' NOT NULL,
	`default_description` text DEFAULT 'Free, easy-to-use calculators for everyday maths, dates, loans, conversions and more.' NOT NULL,
	`default_social_image_id` text,
	`organization` text DEFAULT '{}' NOT NULL,
	`social_profiles` text DEFAULT '[]' NOT NULL,
	`verification_tokens` text DEFAULT '{}' NOT NULL,
	`robots_rules` text DEFAULT '{}' NOT NULL,
	`google_analytics_measurement_id` text DEFAULT '' NOT NULL,
	`google_analytics_enabled` integer DEFAULT false NOT NULL,
	`adsense_publisher_id` text DEFAULT '' NOT NULL,
	`adsense_code` text DEFAULT '' NOT NULL,
	`adsense_enabled` integer DEFAULT false NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`default_social_image_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`seo` text DEFAULT '{}' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_slug_unique` ON `tags` (`slug`);--> statement-breakpoint
CREATE TABLE `upload_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`window_started_at` integer NOT NULL,
	`count` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "upload_rate_limit_count_check" CHECK("upload_rate_limits"."count" > 0)
);
