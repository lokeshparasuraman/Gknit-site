-- Enforce strict unique mobile numbers across user_profiles (multiple NULLs allowed in PostgreSQL)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM (
      SELECT "phone"
      FROM "user_profiles"
      WHERE "phone" IS NOT NULL AND "phone" <> ''
      GROUP BY "phone"
      HAVING COUNT(*) > 1
    ) dup
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_phone_key'
    ) THEN
      ALTER TABLE "user_profiles"
        ADD CONSTRAINT "user_profiles_phone_key" UNIQUE ("phone");
    END IF;
  END IF;
END $$;
