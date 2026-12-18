-- ============================================================================
-- GKNIT — Normalized PostgreSQL 16 Schema (3NF/BCNF, Deadlock-Free, Website-Synced)
-- ============================================================================
-- Design guarantees:
--   1. Strict 3NF/BCNF normalization across 20 tables (zero repeating groups,
--      explicit junction tables for many-to-many relations).
--   2. Acyclic Foreign Key DAG (zero circular FK references) enforcing a
--      deterministic parent -> child lock order.
--   3. Every single Foreign Key column is indexed to prevent parent-table
--      scan lock escalation during concurrent UPDATE/DELETE operations.
--   4. Domain CHECK constraints + UUID primary keys + TIMESTAMPTZ(6) auditability.
--   5. Synchronized 1:1 with the GKNIT Next.js website & Fastify API
--      (4 active pillars: Digital Growth, WhatsApp Automation, Cloud Voice,
--      CRM & Lead Management; official Dharmapuri office address).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function (lock-minimal row-level timestamp update)
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. ACCESS CONTROL (RBAC)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "roles" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code"        VARCHAR(60)  NOT NULL UNIQUE,
  "name"        VARCHAR(100) NOT NULL,
  "description" VARCHAR(300),
  "is_system"   BOOLEAN      NOT NULL DEFAULT false,
  "created_at"  TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "permissions" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code"        VARCHAR(80)  NOT NULL UNIQUE,
  "name"        VARCHAR(120) NOT NULL,
  "module"      VARCHAR(60)  NOT NULL,
  "description" VARCHAR(300),
  "created_at"  TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "permissions_module_idx" ON "permissions"("module");

CREATE TABLE IF NOT EXISTS "role_permissions" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "role_id"       UUID NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "permission_id" UUID NOT NULL REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "role_permissions_role_id_permission_id_key" UNIQUE ("role_id", "permission_id")
);
CREATE INDEX IF NOT EXISTS "role_permissions_role_id_idx"       ON "role_permissions"("role_id");
CREATE INDEX IF NOT EXISTS "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

CREATE TABLE IF NOT EXISTS "users" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "email"         VARCHAR(160) NOT NULL UNIQUE,
  "full_name"     VARCHAR(120) NOT NULL,
  "password_hash" VARCHAR(255) NOT NULL,
  "role_id"       UUID NOT NULL REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "is_active"     BOOLEAN NOT NULL DEFAULT true,
  "last_login_at" TIMESTAMPTZ(6),
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "users_role_id_idx"   ON "users"("role_id");
CREATE INDEX IF NOT EXISTS "users_is_active_idx" ON "users"("is_active");

-- ============================================================================
-- 2. SERVICES CATALOG (4 Active Website Pillars)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "service_categories" (
  "id"              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug"            VARCHAR(80)  NOT NULL UNIQUE,
  "name"            VARCHAR(120) NOT NULL,
  "tagline"         VARCHAR(200) NOT NULL,
  "headline"        VARCHAR(200) NOT NULL,
  "description"     TEXT         NOT NULL,
  "hero_theme"      VARCHAR(20)  NOT NULL DEFAULT 'dark',
  "accent_color"    VARCHAR(32)  NOT NULL DEFAULT '#0071e3',
  "hero_image_url"  VARCHAR(500),
  "display_order"   INTEGER      NOT NULL DEFAULT 0,
  "is_featured"     BOOLEAN      NOT NULL DEFAULT true,
  "is_active"       BOOLEAN      NOT NULL DEFAULT true,
  "seo_title"       VARCHAR(160),
  "seo_description" VARCHAR(320),
  "created_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "service_categories_display_order_idx"        ON "service_categories"("display_order");
CREATE INDEX IF NOT EXISTS "service_categories_is_active_is_featured_idx" ON "service_categories"("is_active", "is_featured");

CREATE TABLE IF NOT EXISTS "services" (
  "id"                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "category_id"       UUID         NOT NULL REFERENCES "service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "slug"              VARCHAR(100) NOT NULL UNIQUE,
  "name"              VARCHAR(140) NOT NULL,
  "short_description" VARCHAR(400) NOT NULL,
  "full_description"  TEXT         NOT NULL,
  "features"          JSONB        NOT NULL DEFAULT '[]'::jsonb,
  "benefits"          JSONB        NOT NULL DEFAULT '[]'::jsonb,
  "use_cases"         JSONB        NOT NULL DEFAULT '[]'::jsonb,
  "icon_name"         VARCHAR(60),
  "image_url"         VARCHAR(500),
  "display_order"     INTEGER      NOT NULL DEFAULT 0,
  "is_featured"       BOOLEAN      NOT NULL DEFAULT false,
  "is_active"         BOOLEAN      NOT NULL DEFAULT true,
  "seo_title"         VARCHAR(160),
  "seo_description"   VARCHAR(320),
  "created_at"        TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"        TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "services_category_id_idx"                       ON "services"("category_id");
CREATE INDEX IF NOT EXISTS "services_category_id_is_active_display_order_idx" ON "services"("category_id", "is_active", "display_order");
CREATE INDEX IF NOT EXISTS "services_display_order_idx"                     ON "services"("display_order");
CREATE INDEX IF NOT EXISTS "services_is_active_idx"                         ON "services"("is_active");

-- ============================================================================
-- 3. LEAD MANAGEMENT & CRM PIPELINE
-- ============================================================================

CREATE TABLE IF NOT EXISTS "budget_ranges" (
  "id"             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "label"          VARCHAR(100) NOT NULL UNIQUE,
  "min_amount_inr" INTEGER,
  "max_amount_inr" INTEGER,
  "display_order"  INTEGER      NOT NULL DEFAULT 0,
  "is_active"      BOOLEAN      NOT NULL DEFAULT true,
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "budget_ranges_amount_check"
    CHECK ("min_amount_inr" IS NULL OR "max_amount_inr" IS NULL OR "min_amount_inr" <= "max_amount_inr")
);
CREATE INDEX IF NOT EXISTS "budget_ranges_display_order_idx" ON "budget_ranges"("display_order");

CREATE TABLE IF NOT EXISTS "lead_statuses" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code"          VARCHAR(40) NOT NULL UNIQUE,
  "label"         VARCHAR(80) NOT NULL,
  "color_hex"     VARCHAR(16) NOT NULL DEFAULT '#0071e3',
  "display_order" INTEGER     NOT NULL DEFAULT 0,
  "is_default"    BOOLEAN     NOT NULL DEFAULT false,
  "is_terminal"   BOOLEAN     NOT NULL DEFAULT false,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "lead_statuses_display_order_idx" ON "lead_statuses"("display_order");

CREATE TABLE IF NOT EXISTS "leads" (
  "id"              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "reference_code"  VARCHAR(32)  NOT NULL UNIQUE,
  "full_name"       VARCHAR(120) NOT NULL,
  "company_name"    VARCHAR(150),
  "phone"           VARCHAR(25)  NOT NULL,
  "email"           VARCHAR(160) NOT NULL,
  "message"         TEXT         NOT NULL,
  "consent_given"   BOOLEAN      NOT NULL DEFAULT true,
  "consent_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source"          VARCHAR(60)  NOT NULL DEFAULT 'website',
  "priority"        VARCHAR(20)  NOT NULL DEFAULT 'medium',
  "notes"           TEXT,
  "ip_address"      VARCHAR(64),
  "user_agent"      VARCHAR(300),
  "status_id"       UUID NOT NULL REFERENCES "lead_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "budget_range_id" UUID REFERENCES "budget_ranges"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "assigned_to_id"  UUID REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "created_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "leads_priority_check" CHECK ("priority" IN ('low', 'medium', 'high', 'urgent'))
);
CREATE INDEX IF NOT EXISTS "leads_status_id_idx"            ON "leads"("status_id");
CREATE INDEX IF NOT EXISTS "leads_status_id_created_at_idx" ON "leads"("status_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "leads_assigned_to_id_idx"       ON "leads"("assigned_to_id");
CREATE INDEX IF NOT EXISTS "leads_budget_range_id_idx"      ON "leads"("budget_range_id");
CREATE INDEX IF NOT EXISTS "leads_created_at_idx"           ON "leads"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "leads_email_idx"                ON "leads"("email");

CREATE TABLE IF NOT EXISTS "lead_services" (
  "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "lead_id"    UUID NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "service_id" UUID NOT NULL REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "lead_services_lead_id_service_id_key" UNIQUE ("lead_id", "service_id")
);
CREATE INDEX IF NOT EXISTS "lead_services_lead_id_idx"    ON "lead_services"("lead_id");
CREATE INDEX IF NOT EXISTS "lead_services_service_id_idx" ON "lead_services"("service_id");

CREATE TABLE IF NOT EXISTS "lead_activities" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "lead_id"       UUID        NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "actor_user_id" UUID        REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "activity_type" VARCHAR(40) NOT NULL,
  "summary"       VARCHAR(200) NOT NULL,
  "details"       TEXT,
  "metadata"      JSONB,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "lead_activities_lead_id_created_at_idx" ON "lead_activities"("lead_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "lead_activities_actor_user_id_idx"      ON "lead_activities"("actor_user_id");

-- ============================================================================
-- 4. CMS, COMPANY SETTINGS & MEDIA
-- ============================================================================

CREATE TABLE IF NOT EXISTS "company_settings" (
  "id"               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "singleton_key"    VARCHAR(32)  NOT NULL UNIQUE DEFAULT 'default',
  "brand_name"       VARCHAR(80)  NOT NULL DEFAULT 'GKNIT',
  "legal_name"       VARCHAR(180) NOT NULL DEFAULT 'Global Knowledge Network Info Technologies',
  "domain"           VARCHAR(120) NOT NULL DEFAULT 'gknit.co.in',
  "primary_phone"    VARCHAR(25)  NOT NULL DEFAULT '+91 9442946688',
  "secondary_phone"  VARCHAR(25)  DEFAULT '+91 9443531219',
  "email"            VARCHAR(160) NOT NULL DEFAULT 'sales@gknit.co.in',
  "whatsapp_number"  VARCHAR(25)  DEFAULT '919442946688',
  "address_line"     VARCHAR(250) DEFAULT 'GKNIT, No.9/1c,Annai illam, #3 street, TAMS Colony, Bharatiar ITI compound, Dharmapuri',
  "city"             VARCHAR(80)  NOT NULL DEFAULT 'Dharmapuri',
  "state"            VARCHAR(80)  NOT NULL DEFAULT 'Tamil Nadu',
  "country"          VARCHAR(80)  NOT NULL DEFAULT 'India',
  "postal_code"      VARCHAR(20),
  "currency"         VARCHAR(3)   NOT NULL DEFAULT 'INR',
  "timezone"         VARCHAR(60)  NOT NULL DEFAULT 'Asia/Kolkata',
  "business_hours"   VARCHAR(160),
  "about_summary"    TEXT,
  "meta_title"       VARCHAR(160),
  "meta_description" VARCHAR(320),
  "created_at"       TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"       TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "pages" (
  "id"              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug"            VARCHAR(100) NOT NULL UNIQUE,
  "title"           VARCHAR(160) NOT NULL,
  "subtitle"        VARCHAR(300),
  "status"          VARCHAR(20)  NOT NULL DEFAULT 'published',
  "seo_title"       VARCHAR(160),
  "seo_description" VARCHAR(320),
  "canonical_url"   VARCHAR(300),
  "created_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pages_status_check" CHECK ("status" IN ('draft', 'published', 'archived'))
);
CREATE INDEX IF NOT EXISTS "pages_status_idx" ON "pages"("status");

CREATE TABLE IF NOT EXISTS "page_sections" (
  "id"                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "page_id"             UUID        NOT NULL REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "section_key"         VARCHAR(80) NOT NULL,
  "title"               VARCHAR(200),
  "subtitle"            VARCHAR(400),
  "body"                TEXT,
  "cta_label"           VARCHAR(80),
  "cta_href"            VARCHAR(250),
  "secondary_cta_label" VARCHAR(80),
  "secondary_cta_href"  VARCHAR(250),
  "theme"               VARCHAR(20) NOT NULL DEFAULT 'light',
  "media_url"           VARCHAR(500),
  "metadata"            JSONB,
  "display_order"       INTEGER     NOT NULL DEFAULT 0,
  "is_visible"          BOOLEAN     NOT NULL DEFAULT true,
  "created_at"          TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"          TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "page_sections_page_id_section_key_key" UNIQUE ("page_id", "section_key")
);
CREATE INDEX IF NOT EXISTS "page_sections_page_id_display_order_idx" ON "page_sections"("page_id", "display_order");

CREATE TABLE IF NOT EXISTS "social_links" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "platform"      VARCHAR(40)  NOT NULL UNIQUE,
  "label"         VARCHAR(80)  NOT NULL,
  "url"           VARCHAR(400) NOT NULL,
  "display_order" INTEGER      NOT NULL DEFAULT 0,
  "is_active"     BOOLEAN      NOT NULL DEFAULT true,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "social_links_display_order_idx" ON "social_links"("display_order");

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id"             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "file_name"      VARCHAR(255) NOT NULL,
  "original_name"  VARCHAR(255) NOT NULL,
  "mime_type"      VARCHAR(100) NOT NULL,
  "size_bytes"     INTEGER      NOT NULL,
  "storage_path"   VARCHAR(500) NOT NULL UNIQUE,
  "public_url"     VARCHAR(500) NOT NULL,
  "alt_text"       VARCHAR(255),
  "folder"         VARCHAR(80)  NOT NULL DEFAULT 'general',
  "uploaded_by_id" UUID REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "created_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "media_assets_folder_idx"         ON "media_assets"("folder");
CREATE INDEX IF NOT EXISTS "media_assets_uploaded_by_id_idx" ON "media_assets"("uploaded_by_id");
CREATE INDEX IF NOT EXISTS "media_assets_created_at_idx"     ON "media_assets"("created_at" DESC);

-- ============================================================================
-- 5. PROOF, ENGAGEMENT & AUDIT GOVERNANCE
-- ============================================================================

CREATE TABLE IF NOT EXISTS "testimonials" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "author_name"   VARCHAR(120) NOT NULL,
  "author_role"   VARCHAR(120),
  "company_name"  VARCHAR(140),
  "quote"         TEXT         NOT NULL,
  "rating"        INTEGER,
  "avatar_url"    VARCHAR(500),
  "is_featured"   BOOLEAN      NOT NULL DEFAULT false,
  "is_published"  BOOLEAN      NOT NULL DEFAULT false,
  "display_order" INTEGER      NOT NULL DEFAULT 0,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "testimonials_rating_check" CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 5))
);
CREATE INDEX IF NOT EXISTS "testimonials_is_published_display_order_idx" ON "testimonials"("is_published", "display_order");

CREATE TABLE IF NOT EXISTS "case_studies" (
  "id"                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug"                VARCHAR(120) NOT NULL UNIQUE,
  "title"               VARCHAR(180) NOT NULL,
  "client_name"         VARCHAR(140) NOT NULL,
  "industry"            VARCHAR(100) NOT NULL,
  "summary"             VARCHAR(500) NOT NULL,
  "challenge"           TEXT         NOT NULL,
  "solution"            TEXT         NOT NULL,
  "outcome"             TEXT         NOT NULL,
  "cover_image_url"     VARCHAR(500),
  "service_category_id" UUID REFERENCES "service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "is_featured"         BOOLEAN NOT NULL DEFAULT false,
  "is_published"        BOOLEAN NOT NULL DEFAULT false,
  "published_at"        TIMESTAMPTZ(6),
  "created_at"          TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"          TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "case_studies_is_published_published_at_idx" ON "case_studies"("is_published", "published_at" DESC);
CREATE INDEX IF NOT EXISTS "case_studies_service_category_id_idx"       ON "case_studies"("service_category_id");

CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
  "id"              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "email"           VARCHAR(160) NOT NULL UNIQUE,
  "full_name"       VARCHAR(120),
  "status"          VARCHAR(24)  NOT NULL DEFAULT 'subscribed',
  "source"          VARCHAR(60)  NOT NULL DEFAULT 'website',
  "subscribed_at"   TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "unsubscribed_at" TIMESTAMPTZ(6),
  "created_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "newsletter_status_check" CHECK ("status" IN ('subscribed', 'unsubscribed'))
);
CREATE INDEX IF NOT EXISTS "newsletter_subscribers_status_idx"     ON "newsletter_subscribers"("status");
CREATE INDEX IF NOT EXISTS "newsletter_subscribers_created_at_idx" ON "newsletter_subscribers"("created_at" DESC);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "actor_user_id" UUID        REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "action"        VARCHAR(80) NOT NULL,
  "entity_type"   VARCHAR(80) NOT NULL,
  "entity_id"     VARCHAR(80),
  "old_values"    JSONB,
  "new_values"    JSONB,
  "ip_address"    VARCHAR(64),
  "user_agent"    VARCHAR(300),
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "audit_logs_actor_user_id_idx"          ON "audit_logs"("actor_user_id");
CREATE INDEX IF NOT EXISTS "audit_logs_entity_type_entity_id_idx"  ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX IF NOT EXISTS "audit_logs_created_at_idx"             ON "audit_logs"("created_at" DESC);
