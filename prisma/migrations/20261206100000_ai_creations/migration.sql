-- Additive migration: existing profiles retain all fields and start with no creations.
ALTER TABLE "SelfProfile" ADD COLUMN "creationsJson" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "VisibilitySetting" ADD COLUMN "showCreations" BOOLEAN NOT NULL DEFAULT true;
