-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED');

-- AlterTable: plans
ALTER TABLE "plans"
  ADD COLUMN "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
  ADD COLUMN "approvedById" TEXT,
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "lastEditedById" TEXT,
  ADD COLUMN "pendingContributors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "pendingChanges" JSONB,
  ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "plans_status_launchAt_idx" ON "plans"("status", "launchAt");

-- AddForeignKey
ALTER TABLE "plans"
  ADD CONSTRAINT "plans_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "plans_lastEditedById_fkey" FOREIGN KEY ("lastEditedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: plan_versions
CREATE TABLE "plan_versions" (
  "id" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "snapshot" JSONB NOT NULL,
  "savedById" TEXT,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "plan_versions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "plan_versions_planId_version_key" ON "plan_versions"("planId", "version");
CREATE INDEX "plan_versions_planId_idx" ON "plan_versions"("planId");

ALTER TABLE "plan_versions"
  ADD CONSTRAINT "plan_versions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "plans"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "plan_versions_savedById_fkey" FOREIGN KEY ("savedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: addons
ALTER TABLE "addons"
  ADD COLUMN "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
  ADD COLUMN "approvedById" TEXT,
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "createdById" TEXT,
  ADD COLUMN "lastEditedById" TEXT,
  ADD COLUMN "pendingContributors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "pendingChanges" JSONB;

ALTER TABLE "addons"
  ADD CONSTRAINT "addons_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "addons_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "addons_lastEditedById_fkey" FOREIGN KEY ("lastEditedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: system_settings
CREATE TABLE "system_settings" (
  "id" TEXT NOT NULL DEFAULT 'global',
  "goodwillApprovalThreshold" DECIMAL(12,2) NOT NULL DEFAULT 500,
  "maxActivePlansPerType" INTEGER NOT NULL DEFAULT 25,
  "defaultPlanValidityDays" INTEGER NOT NULL DEFAULT 28,
  "maxScheduledLaunchesAheadDays" INTEGER NOT NULL DEFAULT 180,
  "requireTwoPersonApproval" BOOLEAN NOT NULL DEFAULT true,
  "lowDataAlertThresholdPct" INTEGER NOT NULL DEFAULT 80,
  "otpExpirySeconds" INTEGER NOT NULL DEFAULT 300,
  "maxFailedLoginAttempts" INTEGER NOT NULL DEFAULT 3,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "updatedById" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "system_settings_goodwill_nonneg" CHECK ("goodwillApprovalThreshold" >= 0),
  CONSTRAINT "system_settings_otp_expiry_fr01" CHECK ("otpExpirySeconds" BETWEEN 30 AND 300),
  CONSTRAINT "system_settings_failed_attempts_fr01" CHECK ("maxFailedLoginAttempts" BETWEEN 1 AND 3)
);

ALTER TABLE "system_settings"
  ADD CONSTRAINT "system_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: audit_logs
ALTER TABLE "audit_logs"
  ADD COLUMN "summary" TEXT;
