ALTER TABLE "customers" ADD COLUMN "alternatePhone" TEXT;
CREATE TABLE "verifications" (
  "identity" TEXT PRIMARY KEY,
  "challengeId" TEXT UNIQUE,
  "purpose" TEXT,
  "target" TEXT,
  "context" TEXT,
  "digest" TEXT,
  "expiresAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "failures" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" TIMESTAMP(3)
);
