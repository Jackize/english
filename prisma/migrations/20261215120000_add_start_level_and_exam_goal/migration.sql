-- Starting level chosen in onboarding, plus an optional IELTS goal.
-- All nullable: existing learners keep their current plan (from A1).
ALTER TABLE "User"
  ADD COLUMN "startLevel" TEXT,
  ADD COLUMN "targetBand" DOUBLE PRECISION,
  ADD COLUMN "examDate" DATE;
