-- GKNIT — Global Knowledge Network Info Technologies
-- Initial Production PostgreSQL Migration
-- Normalized 20-table relational schema with UUID PKs, FKs, indexes & constraints

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. roles
CREATE TABLE "roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(60) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300),
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- 2. permissions
CREATE TABLE "permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "module" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");
CREATE INDEX "permissions_module_idx" ON "permissions"("module");

-- 3. role_permissions
CREATE TABLE "role_permissions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");
CREATE INDEX "role_permissions_role_id_idx" ON "role_permissions"("role_id");
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- 4. users
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(160) NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role_id" UUID NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_role_id_idx" ON "users"("role_id");
CREATE INDEX "users_is_active_idx" ON "users"("is_active");

-- 5. service_categories
CREATE TABLE "service_categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "tagline" VARCHAR(200) NOT NULL,
    "headline" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "hero_theme" VARCHAR(20) NOT NULL DEFAULT 'dark',
    "accent_color" VARCHAR(32) NOT NULL DEFAULT '#0071e3',
    "hero_image_url" VARCHAR(500),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_featured" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "seo_title" VARCHAR(160),
    "seo_description" VARCHAR(320),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "service_categories_slug_key" ON "service_categories"("slug");
CREATE INDEX "service_categories_display_order_idx" ON "service_categories"("display_order");
CREATE INDEX "service_categories_is_active_is_featured_idx" ON "service_categories"("is_active", "is_featured");

-- 6. services
CREATE TABLE "services" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "category_id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name" VARCHAR(140) NOT NULL,
    "short_description" VARCHAR(400) NOT NULL,
    "full_description" TEXT NOT NULL,
    "features" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "benefits" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "use_cases" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "icon_name" VARCHAR(60),
    "image_url" VARCHAR(500),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "seo_title" VARCHAR(160),
    "seo_description" VARCHAR(320),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "services_slug_key" ON "services"("slug");
CREATE INDEX "services_category_id_idx" ON "services"("category_id");
CREATE INDEX "services_display_order_idx" ON "services"("display_order");
CREATE INDEX "services_is_active_idx" ON "services"("is_active");

-- 7. budget_ranges
CREATE TABLE "budget_ranges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "label" VARCHAR(100) NOT NULL,
    "min_amount_inr" INTEGER,
    "max_amount_inr" INTEGER,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_ranges_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "budget_ranges_label_key" ON "budget_ranges"("label");
CREATE INDEX "budget_ranges_display_order_idx" ON "budget_ranges"("display_order");

-- 8. lead_statuses
CREATE TABLE "lead_statuses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(40) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "color_hex" VARCHAR(16) NOT NULL DEFAULT '#0071e3',
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_terminal" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_statuses_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "lead_statuses_code_key" ON "lead_statuses"("code");
CREATE INDEX "lead_statuses_display_order_idx" ON "lead_statuses"("display_order");

-- 9. leads
CREATE TABLE "leads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference_code" VARCHAR(32) NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "company_name" VARCHAR(150),
    "phone" VARCHAR(25) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "consent_given" BOOLEAN NOT NULL DEFAULT true,
    "consent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" VARCHAR(60) NOT NULL DEFAULT 'website',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'medium',
    "notes" TEXT,
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(300),
    "status_id" UUID NOT NULL,
    "budget_range_id" UUID,
    "assigned_to_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "leads_reference_code_key" ON "leads"("reference_code");
CREATE INDEX "leads_status_id_idx" ON "leads"("status_id");
CREATE INDEX "leads_assigned_to_id_idx" ON "leads"("assigned_to_id");
CREATE INDEX "leads_budget_range_id_idx" ON "leads"("budget_range_id");
CREATE INDEX "leads_created_at_idx" ON "leads"("created_at" DESC);
CREATE INDEX "leads_email_idx" ON "leads"("email");

-- 10. lead_services
CREATE TABLE "lead_services" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lead_id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_services_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "lead_services_lead_id_service_id_key" ON "lead_services"("lead_id", "service_id");
CREATE INDEX "lead_services_lead_id_idx" ON "lead_services"("lead_id");
CREATE INDEX "lead_services_service_id_idx" ON "lead_services"("service_id");

-- 11. lead_activities
CREATE TABLE "lead_activities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lead_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "activity_type" VARCHAR(40) NOT NULL,
    "summary" VARCHAR(200) NOT NULL,
    "details" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_activities_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "lead_activities_lead_id_created_at_idx" ON "lead_activities"("lead_id", "created_at" DESC);
CREATE INDEX "lead_activities_actor_user_id_idx" ON "lead_activities"("actor_user_id");

-- 12. company_settings
CREATE TABLE "company_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton_key" VARCHAR(32) NOT NULL DEFAULT 'default',
    "brand_name" VARCHAR(80) NOT NULL DEFAULT 'GKNIT',
    "legal_name" VARCHAR(180) NOT NULL DEFAULT 'Global Knowledge Network Info Technologies',
    "domain" VARCHAR(120) NOT NULL DEFAULT 'gknit.co.in',
    "primary_phone" VARCHAR(25) NOT NULL DEFAULT '+91 9442946688',
    "secondary_phone" VARCHAR(25) DEFAULT '+91 9443531219',
    "email" VARCHAR(160) NOT NULL DEFAULT 'sales@gknit.co.in',
    "whatsapp_number" VARCHAR(25) DEFAULT '919442946688',
    "address_line" VARCHAR(250),
    "city" VARCHAR(80) NOT NULL DEFAULT 'Dharmapuri',
    "state" VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
    "country" VARCHAR(80) NOT NULL DEFAULT 'India',
    "postal_code" VARCHAR(20),
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "timezone" VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    "business_hours" VARCHAR(160),
    "about_summary" TEXT,
    "meta_title" VARCHAR(160),
    "meta_description" VARCHAR(320),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "company_settings_singleton_key_key" ON "company_settings"("singleton_key");

-- 13. pages
CREATE TABLE "pages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" VARCHAR(100) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "subtitle" VARCHAR(300),
    "status" VARCHAR(20) NOT NULL DEFAULT 'published',
    "seo_title" VARCHAR(160),
    "seo_description" VARCHAR(320),
    "canonical_url" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "pages_slug_key" ON "pages"("slug");
CREATE INDEX "pages_status_idx" ON "pages"("status");

-- 14. page_sections
CREATE TABLE "page_sections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "page_id" UUID NOT NULL,
    "section_key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(200),
    "subtitle" VARCHAR(400),
    "body" TEXT,
    "cta_label" VARCHAR(80),
    "cta_href" VARCHAR(250),
    "secondary_cta_label" VARCHAR(80),
    "secondary_cta_href" VARCHAR(250),
    "theme" VARCHAR(20) NOT NULL DEFAULT 'light',
    "media_url" VARCHAR(500),
    "metadata" JSONB,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_sections_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "page_sections_page_id_section_key_key" ON "page_sections"("page_id", "section_key");
CREATE INDEX "page_sections_page_id_display_order_idx" ON "page_sections"("page_id", "display_order");

-- 15. social_links
CREATE TABLE "social_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "platform" VARCHAR(40) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "url" VARCHAR(400) NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "social_links_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "social_links_platform_key" ON "social_links"("platform");
CREATE INDEX "social_links_display_order_idx" ON "social_links"("display_order");

-- 16. media_assets
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "file_name" VARCHAR(255) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "storage_path" VARCHAR(500) NOT NULL,
    "public_url" VARCHAR(500) NOT NULL,
    "alt_text" VARCHAR(255),
    "folder" VARCHAR(80) NOT NULL DEFAULT 'general',
    "uploaded_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "media_assets_storage_path_key" ON "media_assets"("storage_path");
CREATE INDEX "media_assets_folder_idx" ON "media_assets"("folder");
CREATE INDEX "media_assets_created_at_idx" ON "media_assets"("created_at" DESC);

-- 17. testimonials
CREATE TABLE "testimonials" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "author_name" VARCHAR(120) NOT NULL,
    "author_role" VARCHAR(120),
    "company_name" VARCHAR(140),
    "quote" TEXT NOT NULL,
    "rating" INTEGER,
    "avatar_url" VARCHAR(500),
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "testimonials_is_published_display_order_idx" ON "testimonials"("is_published", "display_order");

-- 18. case_studies
CREATE TABLE "case_studies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "client_name" VARCHAR(140) NOT NULL,
    "industry" VARCHAR(100) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "challenge" TEXT NOT NULL,
    "solution" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "cover_image_url" VARCHAR(500),
    "service_category_id" UUID,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_studies_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "case_studies_slug_key" ON "case_studies"("slug");
CREATE INDEX "case_studies_is_published_published_at_idx" ON "case_studies"("is_published", "published_at" DESC);
CREATE INDEX "case_studies_service_category_id_idx" ON "case_studies"("service_category_id");

-- 19. newsletter_subscribers
CREATE TABLE "newsletter_subscribers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(160) NOT NULL,
    "full_name" VARCHAR(120),
    "status" VARCHAR(24) NOT NULL DEFAULT 'subscribed',
    "source" VARCHAR(60) NOT NULL DEFAULT 'website',
    "subscribed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "newsletter_subscribers_email_key" ON "newsletter_subscribers"("email");
CREATE INDEX "newsletter_subscribers_status_idx" ON "newsletter_subscribers"("status");
CREATE INDEX "newsletter_subscribers_created_at_idx" ON "newsletter_subscribers"("created_at" DESC);

-- 20. audit_logs
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_user_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" VARCHAR(80),
    "old_values" JSONB,
    "new_values" JSONB,
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at" DESC);

-- Foreign Keys
ALTER TABLE "role_permissions"
    ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "users"
    ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "services"
    ADD CONSTRAINT "services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "leads"
    ADD CONSTRAINT "leads_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "leads_budget_range_id_fkey" FOREIGN KEY ("budget_range_id") REFERENCES "budget_ranges"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT "leads_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "lead_services"
    ADD CONSTRAINT "lead_services_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "lead_services_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "lead_activities"
    ADD CONSTRAINT "lead_activities_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "lead_activities_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "page_sections"
    ADD CONSTRAINT "page_sections_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "media_assets"
    ADD CONSTRAINT "media_assets_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "case_studies"
    ADD CONSTRAINT "case_studies_service_category_id_fkey" FOREIGN KEY ("service_category_id") REFERENCES "service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
    ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
