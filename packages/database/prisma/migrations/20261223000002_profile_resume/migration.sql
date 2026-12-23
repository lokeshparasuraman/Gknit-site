ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "resume_url" VARCHAR(500);
ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "resume_name" VARCHAR(200);
