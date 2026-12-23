-- Normalized user profiles (1:1 separated from auth credentials in `users`)
CREATE TABLE IF NOT EXISTS "user_profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "phone" VARCHAR(25),
    "phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "company_name" VARCHAR(150),
    "city" VARCHAR(80),
    "state" VARCHAR(80),
    "avatar_url" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "user_profiles_user_id_key" UNIQUE ("user_id"),
    CONSTRAINT "user_profiles_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "user_profiles_phone_idx" ON "user_profiles"("phone");

-- Normalized mobile OTP challenges for password reset (hashed OTP only, never plaintext)
CREATE TABLE IF NOT EXISTS "password_reset_otps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "phone" VARCHAR(25) NOT NULL,
    "otp_hash" VARCHAR(128) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "request_ip" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_otps_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "password_reset_otps_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "password_reset_otps_user_id_expires_at_idx"
  ON "password_reset_otps"("user_id", "expires_at");
CREATE INDEX IF NOT EXISTS "password_reset_otps_phone_created_at_idx"
  ON "password_reset_otps"("phone", "created_at" DESC);

-- Optional normalized owner link from customer inquiries/applications (`leads`) to `users`
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "user_id" UUID;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leads_user_id_fkey'
  ) THEN
    ALTER TABLE "leads"
      ADD CONSTRAINT "leads_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "leads_user_id_idx" ON "leads"("user_id");
