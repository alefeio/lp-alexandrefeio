-- COM-LEADS-1: contatos comerciais institucionais (aditivo; não altera LandingPageLead).

CREATE TYPE "ContactLeadStatus" AS ENUM (
  'NEW',
  'IN_PROGRESS',
  'QUALIFIED',
  'PROPOSAL_SENT',
  'CONVERTED',
  'LOST',
  'ARCHIVED'
);

CREATE TYPE "ContactNotificationKind" AS ENUM ('ADMIN', 'CONFIRMATION');

CREATE TYPE "ContactNotificationStatus" AS ENUM (
  'PENDING',
  'PROCESSING',
  'ACCEPTED',
  'FAILED',
  'UNKNOWN'
);

CREATE TABLE "contact_lead" (
  "id" TEXT NOT NULL,
  "submissionId" TEXT NOT NULL,
  "contentHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "company" TEXT NOT NULL,
  "whatsapp" TEXT NOT NULL,
  "whatsappDigits" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "objective" TEXT NOT NULL,
  "objectiveLabel" TEXT NOT NULL,
  "modality" TEXT,
  "serviceName" TEXT,
  "sourcePath" TEXT,
  "attribution" JSONB,
  "status" "ContactLeadStatus" NOT NULL DEFAULT 'NEW',
  "isTest" BOOLEAN NOT NULL DEFAULT false,
  "nextContactAt" TIMESTAMP(3),
  "proposalCents" INTEGER,
  "lostReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "contact_lead_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "contact_lead_submissionId_key" ON "contact_lead"("submissionId");
CREATE INDEX "contact_lead_status_createdAt_idx" ON "contact_lead"("status", "createdAt");
CREATE INDEX "contact_lead_isTest_createdAt_idx" ON "contact_lead"("isTest", "createdAt");
CREATE INDEX "contact_lead_email_createdAt_idx" ON "contact_lead"("email", "createdAt");
CREATE INDEX "contact_lead_createdAt_idx" ON "contact_lead"("createdAt");

CREATE TABLE "contact_lead_notification" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "kind" "ContactNotificationKind" NOT NULL,
  "status" "ContactNotificationStatus" NOT NULL DEFAULT 'PENDING',
  "providerMessageId" TEXT,
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "lastAttemptAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "contact_lead_notification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "contact_lead_notification_kind" ON "contact_lead_notification"("leadId", "kind");
CREATE INDEX "contact_lead_notification_status_updatedAt_idx" ON "contact_lead_notification"("status", "updatedAt");

ALTER TABLE "contact_lead_notification"
  ADD CONSTRAINT "contact_lead_notification_leadId_fkey"
  FOREIGN KEY ("leadId") REFERENCES "contact_lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "contact_lead_activity" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "kind" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "fromStatus" "ContactLeadStatus",
  "toStatus" "ContactLeadStatus",
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "contact_lead_activity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "contact_lead_activity_leadId_createdAt_idx" ON "contact_lead_activity"("leadId", "createdAt");

ALTER TABLE "contact_lead_activity"
  ADD CONSTRAINT "contact_lead_activity_leadId_fkey"
  FOREIGN KEY ("leadId") REFERENCES "contact_lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "contact_lead_rate_limit_bucket" (
  "id" TEXT NOT NULL,
  "namespace" TEXT NOT NULL,
  "hashedKey" TEXT NOT NULL,
  "windowBucket" INTEGER NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "contact_lead_rate_limit_bucket_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "contact_lead_rate_limit_bucket_key"
  ON "contact_lead_rate_limit_bucket"("namespace", "hashedKey", "windowBucket");
CREATE INDEX "contact_lead_rate_limit_bucket_expiresAt_idx" ON "contact_lead_rate_limit_bucket"("expiresAt");
