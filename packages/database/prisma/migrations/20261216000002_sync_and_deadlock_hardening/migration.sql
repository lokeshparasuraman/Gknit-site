-- ============================================================================
-- GKNIT — Website Sync & Deadlock-Free Hardening Migration
-- ============================================================================

-- 1. Missing FK & composite indexes (prevents parent-table scan lock escalation)
CREATE INDEX IF NOT EXISTS "media_assets_uploaded_by_id_idx"
  ON "media_assets"("uploaded_by_id");

CREATE INDEX IF NOT EXISTS "services_category_id_is_active_display_order_idx"
  ON "services"("category_id", "is_active", "display_order");

CREATE INDEX IF NOT EXISTS "leads_status_id_created_at_idx"
  ON "leads"("status_id", "created_at" DESC);

-- 2. Strict 3NF/BCNF domain CHECK constraints (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'budget_ranges_amount_check'
  ) THEN
    ALTER TABLE "budget_ranges"
      ADD CONSTRAINT "budget_ranges_amount_check"
      CHECK ("min_amount_inr" IS NULL OR "max_amount_inr" IS NULL OR "min_amount_inr" <= "max_amount_inr");
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'testimonials_rating_check'
  ) THEN
    ALTER TABLE "testimonials"
      ADD CONSTRAINT "testimonials_rating_check"
      CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 5));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leads_priority_check'
  ) THEN
    ALTER TABLE "leads"
      ADD CONSTRAINT "leads_priority_check"
      CHECK ("priority" IN ('low', 'medium', 'high', 'urgent'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'newsletter_status_check'
  ) THEN
    ALTER TABLE "newsletter_subscribers"
      ADD CONSTRAINT "newsletter_status_check"
      CHECK ("status" IN ('subscribed', 'unsubscribed'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pages_status_check'
  ) THEN
    ALTER TABLE "pages"
      ADD CONSTRAINT "pages_status_check"
      CHECK ("status" IN ('draft', 'published', 'archived'));
  END IF;
END $$;

-- 3. Synchronize office address default & live singleton row with website
ALTER TABLE "company_settings"
  ALTER COLUMN "address_line"
  SET DEFAULT 'GKNIT, No.9/1c, illam, #3 street, TAMS Colony, Bharatiar ITI compound, Dharmapuri';

UPDATE "company_settings"
SET "address_line" = 'GKNIT, No.9/1c, illam, #3 street, TAMS Colony, Bharatiar ITI compound, Dharmapuri',
    "about_summary" = 'Global Knowledge Network Info Technologies (GKNIT) engineers intelligent business automation, digital products, cloud communication infrastructure, and CRM systems for modern enterprises.',
    "meta_description" = 'Intelligent automation, digital experiences, cloud telephony, and CRM solutions engineered for modern businesses.',
    "updated_at" = CURRENT_TIMESTAMP
WHERE "singleton_key" = 'default';

-- 4. Synchronize service catalog with website (remove deprecated ai-employees safely)
DO $$
DECLARE
  v_ai_cat_id UUID;
  v_has_lead_refs BOOLEAN;
BEGIN
  SELECT "id" INTO v_ai_cat_id FROM "service_categories" WHERE "slug" = 'ai-employees';

  IF v_ai_cat_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM "lead_services" ls
      INNER JOIN "services" s ON s."id" = ls."service_id"
      WHERE s."category_id" = v_ai_cat_id
    ) INTO v_has_lead_refs;

    IF v_has_lead_refs THEN
      -- Preserve historical lead integrity without FK violation
      UPDATE "services" SET "is_active" = false, "updated_at" = CURRENT_TIMESTAMP
      WHERE "category_id" = v_ai_cat_id;

      UPDATE "service_categories" SET "is_active" = false, "is_featured" = false, "updated_at" = CURRENT_TIMESTAMP
      WHERE "id" = v_ai_cat_id;
    ELSE
      DELETE FROM "services" WHERE "category_id" = v_ai_cat_id;
      DELETE FROM "service_categories" WHERE "id" = v_ai_cat_id;
    END IF;
  END IF;

  -- Align display order of remaining 4 active pillars
  UPDATE "service_categories"
  SET "display_order" = 4, "updated_at" = CURRENT_TIMESTAMP
  WHERE "slug" = 'crm-lead-management';
END $$;
