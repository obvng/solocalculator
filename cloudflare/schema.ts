import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, unique, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });
const boolean = (name: string) => integer(name, { mode: "boolean" });
const jsonb = (name: string) => text(name, { mode: "json" });
const contentStatus = (name: string) => text(name, { enum: ["draft", "scheduled", "published", "archived"] });

const timestamps = {
  createdAt: timestamp("created_at").notNull().$defaultFn(() => new Date()),
  updatedAt: timestamp("updated_at").notNull().$defaultFn(() => new Date()),
};

export const owners = sqliteTable("owners", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull().default("SoloCalculator"),
  ...timestamps,
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    ownerId: text("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => [index("sessions_owner_index").on(table.ownerId)],
);

export const media = sqliteTable(
  "media",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    storagePath: text("storage_path").notNull().unique(),
    publicUrl: text("public_url").notNull(),
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    byteSize: integer("byte_size").notNull(),
    sha256: text("sha256"),
    processingVersion: integer("processing_version").notNull().default(0),
    altText: text("alt_text").notNull().default(""),
    caption: text("caption").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    check("media_mime_type_check", sql`${table.mimeType} in ('image/jpeg','image/png','image/webp')`),
    check("media_width_check", sql`${table.width} > 0 and ${table.width} <= 12000`),
    check("media_height_check", sql`${table.height} > 0 and ${table.height} <= 12000`),
    check("media_pixel_count_check", sql`${table.width} * ${table.height} <= 40000000`),
    check("media_byte_size_check", sql`${table.byteSize} > 0 and ${table.byteSize} <= 10485760`),
    check("media_processing_version_check", sql`${table.processingVersion} in (0, 1)`),
    check("media_sha256_check", sql`${table.processingVersion} = 0 or (${table.sha256} is not null and length(${table.sha256}) = 64 and ${table.sha256} not glob '*[^a-f0-9]*')`),
  ],
);

export const uploadRateLimits = sqliteTable(
  "upload_rate_limits",
  {
    key: text("key").primaryKey(),
    windowStartedAt: timestamp("window_started_at").notNull(),
    count: integer("count").notNull(),
    updatedAt: timestamp("updated_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => [check("upload_rate_limit_count_check", sql`${table.count} > 0`)],
);

export const securityEvents = sqliteTable(
  "security_events",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    ownerId: text("owner_id").references(() => owners.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull(),
    reasonCode: text("reason_code").notNull(),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at").notNull().$defaultFn(() => new Date()),
  },
  (table) => [index("security_events_created_index").on(table.createdAt)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull().default(""),
    slug: text("slug").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    editorDocument: jsonb("editor_document").notNull().default({ type: "doc", content: [] }),
    sanitizedHtml: text("sanitized_html").notNull().default(""),
    sourceHtml: text("source_html"),
    status: contentStatus("status").notNull().default("draft"),
    featuredImageId: text("featured_image_id").references(() => media.id, { onDelete: "restrict" }),
    socialImageId: text("social_image_id").references(() => media.id, { onDelete: "restrict" }),
    authorDisplayName: text("author_display_name").notNull().default("SoloCalculator"),
    seo: jsonb("seo").notNull().default({}),
    relatedPageKeys: jsonb("related_page_keys").$type<string[]>().notNull().default([]),
    relatedPostIds: jsonb("related_post_ids").$type<string[]>().notNull().default([]),
    version: integer("version").notNull().default(1),
    scheduledAt: timestamp("scheduled_at"),
    publishedAt: timestamp("published_at"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("posts_slug_unique").on(sql`lower(${table.slug})`),
    index("posts_publication_index").on(table.status, table.publishedAt),
    check("posts_slug_check", sql`${table.slug} = lower(${table.slug}) and length(${table.slug}) > 0 and ${table.slug} not glob '*[^a-z0-9-]*' and ${table.slug} not like '%--%' and trim(${table.slug}, '-') = ${table.slug}`),
    check("posts_version_check", sql`${table.version} > 0`),
  ],
);

export const postRevisions = sqliteTable(
  "post_revisions",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    sanitizedHtml: text("sanitized_html").notNull(),
    authorDisplayName: text("author_display_name").notNull(),
    featuredImageId: text("featured_image_id").references(() => media.id, { onDelete: "restrict" }),
    socialImageId: text("social_image_id").references(() => media.id, { onDelete: "restrict" }),
    seo: jsonb("seo").notNull().default({}),
    relatedPageKeys: jsonb("related_page_keys").$type<string[]>().notNull().default([]),
    relatedPostIds: jsonb("related_post_ids").$type<string[]>().notNull().default([]),
    publishedAt: timestamp("published_at").notNull().$defaultFn(() => new Date()),
    isCurrent: boolean("is_current").notNull().default(true),
  },
  (table) => [
    unique("post_revisions_post_revision_unique").on(table.postId, table.revision),
    uniqueIndex("post_revisions_current_unique").on(table.postId).where(sql`${table.isCurrent}`),
    uniqueIndex("post_revisions_current_slug_unique").on(sql`lower(${table.slug})`).where(sql`${table.isCurrent}`),
    check("post_revisions_revision_check", sql`${table.revision} > 0`),
  ],
);

export const pageSeo = sqliteTable("page_seo", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  pageKey: text("page_key").notNull().unique(),
  pathname: text("pathname").notNull().unique(),
  browserTitle: text("browser_title").notNull().default(""),
  metaDescription: text("meta_description").notNull().default(""),
  introductionHtml: text("introduction_html").notNull().default(""),
  supportingSections: jsonb("supporting_sections").notNull().default([]),
  canonicalUrl: text("canonical_url").notNull().default(""),
  breadcrumbLabel: text("breadcrumb_label").notNull().default(""),
  noIndex: boolean("no_index").notNull().default(false),
  noFollow: boolean("no_follow").notNull().default(false),
  includeInSitemap: boolean("include_in_sitemap").notNull().default(true),
  sitemapPriority: text("sitemap_priority").notNull().default("0.8"),
  changeFrequency: text("change_frequency").notNull().default("monthly"),
  openGraph: jsonb("open_graph").notNull().default({}),
  xCard: jsonb("x_card").notNull().default({}),
  keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
  schemaConfig: jsonb("schema_config").notNull().default({}),
  faqItems: jsonb("faq_items").notNull().default([]),
  relatedPageKeys: jsonb("related_page_keys").$type<string[]>().notNull().default([]),
  relatedPostIds: jsonb("related_post_ids").$type<string[]>().notNull().default([]),
  ...timestamps,
});

function taxonomyTable(name: "categories" | "tags") {
  return sqliteTable(name, {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    seo: jsonb("seo").notNull().default({}),
    ...timestamps,
  });
}

export const categories = taxonomyTable("categories");
export const tags = taxonomyTable("tags");

export const postCategories = sqliteTable("post_categories", {
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
}, (table) => [primaryKey({ columns: [table.postId, table.categoryId] })]);

export const postTags = sqliteTable("post_tags", {
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  tagId: text("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (table) => [primaryKey({ columns: [table.postId, table.tagId] })]);

export const redirects = sqliteTable("redirects", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  sourcePath: text("source_path").notNull().unique(),
  destination: text("destination").notNull(),
  statusCode: integer("status_code").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  ...timestamps,
});

export const redirectHistory = sqliteTable("redirect_history", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  redirectId: text("redirect_id").references(() => redirects.id, { onDelete: "set null" }),
  previousValue: jsonb("previous_value").notNull(),
  changedAt: timestamp("changed_at").notNull().$defaultFn(() => new Date()),
});

export const siteSettings = sqliteTable("site_settings", {
  id: boolean("id").primaryKey().default(true),
  siteName: text("site_name").notNull().default("SoloCalculator"),
  titleTemplate: text("title_template").notNull().default("%s | SoloCalculator"),
  defaultDescription: text("default_description").notNull().default("Free, easy-to-use calculators for everyday maths, dates, loans, conversions and more."),
  defaultSocialImageId: text("default_social_image_id").references(() => media.id, { onDelete: "set null" }),
  organization: jsonb("organization").notNull().default({}),
  socialProfiles: jsonb("social_profiles").$type<string[]>().notNull().default([]),
  verificationTokens: jsonb("verification_tokens").notNull().default({}),
  robotsRules: jsonb("robots_rules").notNull().default({}),
  googleAnalyticsMeasurementId: text("google_analytics_measurement_id").notNull().default(""),
  googleAnalyticsEnabled: boolean("google_analytics_enabled").notNull().default(false),
  adsensePublisherId: text("adsense_publisher_id").notNull().default(""),
  adsenseCode: text("adsense_code").notNull().default(""),
  adsenseEnabled: boolean("adsense_enabled").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().$defaultFn(() => new Date()),
});

export const seoAuditResults = sqliteTable("seo_audit_results", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id").notNull(),
  issues: jsonb("issues").notNull().default([]),
  checkedAt: timestamp("checked_at").notNull().$defaultFn(() => new Date()),
}, (table) => [unique("seo_audit_resource_unique").on(table.resourceType, table.resourceId)]);

export type SiteSettingsRow = typeof siteSettings.$inferSelect;

// Store bounded chunks to stay under the D1 row size limit.
export const mediaChunks = sqliteTable("media_chunks", {
  path: text("path").notNull(),
  part: integer("part").notNull(),
  data: text("data").notNull(),
}, table => [primaryKey({columns: [table.path, table.part]})]);
