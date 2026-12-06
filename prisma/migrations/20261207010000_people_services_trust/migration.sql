-- CreateEnum
CREATE TYPE "VerificationMethod" AS ENUM ('OAUTH', 'PUBLIC_API', 'DEV_PUBLIC_HANDLE');

-- CreateEnum
CREATE TYPE "PricingUnit" AS ENUM ('FIXED', 'HOURLY', 'PER_TASK', 'PER_PROJECT');

-- CreateEnum
CREATE TYPE "Availability" AS ENUM ('AVAILABLE', 'LIMITED', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "ContactMethod" AS ENUM ('URL', 'X_DM', 'GITHUB', 'PLATFORM_INQUIRY');

-- CreateEnum
CREATE TYPE "UsageSource" AS ENUM ('MCP_GET_TOOL_CONTENT', 'REST_CONTENT');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "platformRefreshAttemptAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ConnectedAccount" ADD COLUMN     "metricsVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "refreshLeaseId" TEXT,
ADD COLUMN     "refreshLeaseUntil" TIMESTAMP(3),
ADD COLUMN     "verificationMethod" "VerificationMethod",
ADD COLUMN     "verifiedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "VisibilitySetting" ADD COLUMN     "discoverable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "discoverableSince" TIMESTAMP(3),
ADD COLUMN     "showDiscoverScore" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showServices" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showUsageStats" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "allowAgentRead" SET DEFAULT false,
ALTER COLUMN "showOnLeaderboard" SET DEFAULT false;

-- CreateTable
CREATE TABLE "Service" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT[],
    "priceMinMinor" INTEGER,
    "priceMaxMinor" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "pricingUnit" "PricingUnit" NOT NULL DEFAULT 'PER_PROJECT',
    "deliveryDaysMin" INTEGER,
    "deliveryDaysMax" INTEGER,
    "availability" "Availability" NOT NULL DEFAULT 'AVAILABLE',
    "availableFrom" TIMESTAMP(3),
    "contactMethod" "ContactMethod" NOT NULL DEFAULT 'URL',
    "contactUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "inquiryEnabled" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileSearchIndex" (
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "headline" TEXT,
    "tags" TEXT[],
    "searchText" TEXT NOT NULL,
    "oauthVerified" INTEGER NOT NULL DEFAULT 0,
    "semiVerified" INTEGER NOT NULL DEFAULT 0,
    "availability" "WorkStatus",
    "servicesCount" INTEGER NOT NULL DEFAULT 0,
    "usage30d" INTEGER NOT NULL DEFAULT 0,
    "discoverScore" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileSearchIndex_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ToolUsageDaily" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "creationId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "actorHash" TEXT NOT NULL,
    "source" "UsageSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ToolUsageDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToolUsageTotal" (
    "userId" TEXT NOT NULL,
    "creationId" TEXT NOT NULL,
    "readerDays" INTEGER NOT NULL DEFAULT 0,
    "since" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ToolUsageTotal_pkey" PRIMARY KEY ("userId","creationId")
);

-- CreateTable
CREATE TABLE "ToolStaticCheck" (
    "userId" TEXT NOT NULL,
    "creationId" TEXT NOT NULL,
    "contentSha256" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "method" TEXT NOT NULL,
    "detail" TEXT NOT NULL,

    CONSTRAINT "ToolStaticCheck_pkey" PRIMARY KEY ("userId","creationId")
);

-- CreateIndex
CREATE INDEX "Service_userId_sortOrder_idx" ON "Service"("userId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileSearchIndex_username_key" ON "ProfileSearchIndex"("username");

-- CreateIndex
CREATE INDEX "ProfileSearchIndex_oauthVerified_idx" ON "ProfileSearchIndex"("oauthVerified" DESC);

-- CreateIndex
CREATE INDEX "ProfileSearchIndex_tags_idx" ON "ProfileSearchIndex" USING GIN ("tags");

-- CreateIndex
CREATE INDEX "ToolUsageDaily_userId_day_idx" ON "ToolUsageDaily"("userId", "day");

-- CreateIndex
CREATE INDEX "ToolUsageDaily_day_idx" ON "ToolUsageDaily"("day");

-- CreateIndex
CREATE UNIQUE INDEX "ToolUsageDaily_userId_creationId_day_actorHash_key" ON "ToolUsageDaily"("userId", "creationId", "day", "actorHash");

-- CreateIndex
CREATE INDEX "User_platformRefreshAttemptAt_idx" ON "User"("platformRefreshAttemptAt");

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileSearchIndex" ADD CONSTRAINT "ProfileSearchIndex_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolUsageDaily" ADD CONSTRAINT "ToolUsageDaily_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolUsageTotal" ADD CONSTRAINT "ToolUsageTotal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolStaticCheck" ADD CONSTRAINT "ToolStaticCheck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Existing tokens establish the method, but not a fabricated first-verification date.
UPDATE "ConnectedAccount" SET "verificationMethod" = 'OAUTH', "metricsVerifiedAt" = CASE WHEN "provider" <> 'LINKEDIN' AND "lastSyncStatus" = 'OK' THEN "lastSyncedAt" ELSE NULL END WHERE "encryptedAccessToken" IS NOT NULL;
UPDATE "ConnectedAccount" SET "verificationMethod" = 'DEV_PUBLIC_HANDLE' WHERE "encryptedAccessToken" IS NULL AND ("providerAccountId" LIKE 'gh-public-%' OR "providerAccountId" LIKE 'hf-public-%');
ALTER TABLE "Service" ADD CONSTRAINT "Service_inquiry_disabled" CHECK ("inquiryEnabled" = false AND "contactMethod" <> 'PLATFORM_INQUIRY');
