-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AccountProvider" AS ENUM ('X', 'YOUTUBE', 'LINKEDIN', 'GITHUB', 'HUGGINGFACE');

-- CreateEnum
CREATE TYPE "LightTier" AS ENUM ('SELF_REPORTED', 'SEMI_VERIFIED', 'FULL_VERIFIED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'FLAGGED');

-- CreateEnum
CREATE TYPE "WorkStatus" AS ENUM ('HIRING', 'OPEN_TO_GIGS', 'JOB_SEEKING', 'HIDDEN');

-- CreateEnum
CREATE TYPE "PackageEcosystem" AS ENUM ('NPM', 'PYPI');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "email" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "activityScore" INTEGER NOT NULL DEFAULT 0,
    "currentStreak" INTEGER NOT NULL DEFAULT 0,
    "activeDays30d" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSession" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConnectedAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "AccountProvider" NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "username" TEXT,
    "displayName" TEXT,
    "profileUrl" TEXT,
    "avatarUrl" TEXT,
    "encryptedAccessToken" TEXT,
    "encryptedRefreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "scopes" TEXT,
    "metricsJson" JSONB,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncStatus" TEXT NOT NULL DEFAULT 'OK',
    "lastSyncError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConnectedAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiTool" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "category" TEXT NOT NULL DEFAULT 'AI Coding / Assistant',
    "iconKey" TEXT NOT NULL,
    "iconUrl" TEXT,
    "officialUrl" TEXT NOT NULL,
    "description" TEXT,
    "supportsMcp" BOOLEAN NOT NULL DEFAULT true,
    "expectedClientPatterns" TEXT[],
    "mcpSetupGuideJson" JSONB NOT NULL,
    "testedStatus" TEXT NOT NULL DEFAULT 'SUPPORTED',
    "testedNote" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiTool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToolLightRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "tier" "LightTier" NOT NULL DEFAULT 'SELF_REPORTED',
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "firstLitAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastVerifiedAt" TIMESTAMP(3),
    "clientName" TEXT,
    "clientVersion" TEXT,
    "matchedExpectedClient" BOOLEAN NOT NULL DEFAULT false,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'NONE',
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "officialVerifiedAt" TIMESTAMP(3),
    "officialAuthProvider" TEXT,
    "paidTierStatus" TEXT,
    "paidVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToolLightRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "clientName" TEXT,
    "clientVersion" TEXT,
    "protocolVersion" TEXT,
    "userAgent" TEXT,
    "ipHash" TEXT,
    "matchedExpectedClient" BOOLEAN,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GithubSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "githubUsername" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "profileUrl" TEXT,
    "totalPublicRepos" INTEGER NOT NULL DEFAULT 0,
    "totalStars" INTEGER NOT NULL DEFAULT 0,
    "topReposJson" JSONB NOT NULL DEFAULT '[]',
    "contributedReposCount" INTEGER NOT NULL DEFAULT 0,
    "contributedReposMethod" TEXT NOT NULL DEFAULT '',
    "mergedExternalPrCount" INTEGER NOT NULL DEFAULT 0,
    "representativePrReposJson" JSONB NOT NULL DEFAULT '[]',
    "aiReposCount" INTEGER NOT NULL DEFAULT 0,
    "aiReposStars" INTEGER NOT NULL DEFAULT 0,
    "aiReposJson" JSONB NOT NULL DEFAULT '[]',
    "publishedMcpCount" INTEGER NOT NULL DEFAULT 0,
    "publishedMcpJson" JSONB NOT NULL DEFAULT '[]',
    "contributionCalendarJson" JSONB NOT NULL DEFAULT '{}',
    "totalLastYearContribs" INTEGER NOT NULL DEFAULT 0,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "syncStatus" TEXT NOT NULL DEFAULT 'OK',
    "syncError" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GithubSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HuggingFaceSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hfUsername" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "profileUrl" TEXT,
    "modelsCount" INTEGER NOT NULL DEFAULT 0,
    "datasetsCount" INTEGER NOT NULL DEFAULT 0,
    "spacesCount" INTEGER NOT NULL DEFAULT 0,
    "totalModelLikes" INTEGER NOT NULL DEFAULT 0,
    "totalModelDownloads" INTEGER NOT NULL DEFAULT 0,
    "totalDatasetLikes" INTEGER NOT NULL DEFAULT 0,
    "totalDatasetDownloads" INTEGER NOT NULL DEFAULT 0,
    "totalSpaceLikes" INTEGER NOT NULL DEFAULT 0,
    "topItemsJson" JSONB NOT NULL DEFAULT '[]',
    "publishDatesJson" JSONB NOT NULL DEFAULT '[]',
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "syncStatus" TEXT NOT NULL DEFAULT 'OK',
    "syncError" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HuggingFaceSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "githubCount" INTEGER NOT NULL DEFAULT 0,
    "toolVerifyCount" INTEGER NOT NULL DEFAULT 0,
    "hfPublishCount" INTEGER NOT NULL DEFAULT 0,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "detailsJson" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SelfProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bio" TEXT,
    "city" TEXT,
    "specialties" TEXT[],
    "productLinksJson" JSONB NOT NULL DEFAULT '[]',
    "hackathonAwardsJson" JSONB NOT NULL DEFAULT '[]',
    "currentStatus" "WorkStatus" NOT NULL DEFAULT 'HIDDEN',
    "linkedinProfileUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SelfProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisibilitySetting" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "showToolsWall" BOOLEAN NOT NULL DEFAULT true,
    "showSelfReportedTools" BOOLEAN NOT NULL DEFAULT true,
    "showGithub" BOOLEAN NOT NULL DEFAULT true,
    "showHuggingFace" BOOLEAN NOT NULL DEFAULT true,
    "showMcpServices" BOOLEAN NOT NULL DEFAULT true,
    "showHeatmap" BOOLEAN NOT NULL DEFAULT true,
    "showActivityScore" BOOLEAN NOT NULL DEFAULT true,
    "showBio" BOOLEAN NOT NULL DEFAULT true,
    "showCity" BOOLEAN NOT NULL DEFAULT true,
    "showSpecialties" BOOLEAN NOT NULL DEFAULT true,
    "showProducts" BOOLEAN NOT NULL DEFAULT true,
    "showAwards" BOOLEAN NOT NULL DEFAULT true,
    "showSocials" BOOLEAN NOT NULL DEFAULT true,
    "showCurrentStatus" BOOLEAN NOT NULL DEFAULT true,
    "allowAgentRead" BOOLEAN NOT NULL DEFAULT true,
    "showOnLeaderboard" BOOLEAN NOT NULL DEFAULT true,
    "fieldOverrides" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VisibilitySetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemConfig" (
    "key" TEXT NOT NULL,
    "valueJson" JSONB NOT NULL,
    "description" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "PackageSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ecosystem" "PackageEcosystem" NOT NULL,
    "packageName" TEXT NOT NULL,
    "version" TEXT,
    "downloadsLastMonth" INTEGER NOT NULL DEFAULT 0,
    "packageUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PackageSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrcidWorkSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orcidId" TEXT NOT NULL,
    "putCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "journal" TEXT,
    "publishYear" INTEGER,
    "doi" TEXT,
    "workUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcidWorkSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationRateBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationRateBucket_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_activityScore_idx" ON "User"("activityScore" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "UserSession_tokenHash_key" ON "UserSession"("tokenHash");

-- CreateIndex
CREATE INDEX "UserSession_userId_idx" ON "UserSession"("userId");

-- CreateIndex
CREATE INDEX "ConnectedAccount_userId_idx" ON "ConnectedAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectedAccount_userId_provider_key" ON "ConnectedAccount"("userId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "ConnectedAccount_provider_providerAccountId_key" ON "ConnectedAccount"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "AiTool_slug_key" ON "AiTool"("slug");

-- CreateIndex
CREATE INDEX "AiTool_isActive_sortOrder_idx" ON "AiTool"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "ToolLightRecord_toolId_tier_idx" ON "ToolLightRecord"("toolId", "tier");

-- CreateIndex
CREATE INDEX "ToolLightRecord_needsReview_reviewStatus_idx" ON "ToolLightRecord"("needsReview", "reviewStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ToolLightRecord_userId_toolId_key" ON "ToolLightRecord"("userId", "toolId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationCode_code_key" ON "VerificationCode"("code");

-- CreateIndex
CREATE INDEX "VerificationCode_userId_createdAt_idx" ON "VerificationCode"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VerificationCode_expiresAt_idx" ON "VerificationCode"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "GithubSnapshot_userId_key" ON "GithubSnapshot"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "HuggingFaceSnapshot_userId_key" ON "HuggingFaceSnapshot"("userId");

-- CreateIndex
CREATE INDEX "DailyActivity_userId_date_idx" ON "DailyActivity"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyActivity_userId_date_key" ON "DailyActivity"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "SelfProfile_userId_key" ON "SelfProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VisibilitySetting_userId_key" ON "VisibilitySetting"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PackageSnapshot_userId_ecosystem_packageName_key" ON "PackageSnapshot"("userId", "ecosystem", "packageName");

-- CreateIndex
CREATE UNIQUE INDEX "OrcidWorkSnapshot_userId_putCode_key" ON "OrcidWorkSnapshot"("userId", "putCode");

-- CreateIndex
CREATE INDEX "VerificationRateBucket_expiresAt_idx" ON "VerificationRateBucket"("expiresAt");

-- AddForeignKey
ALTER TABLE "UserSession" ADD CONSTRAINT "UserSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConnectedAccount" ADD CONSTRAINT "ConnectedAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolLightRecord" ADD CONSTRAINT "ToolLightRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToolLightRecord" ADD CONSTRAINT "ToolLightRecord_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "AiTool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationCode" ADD CONSTRAINT "VerificationCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationCode" ADD CONSTRAINT "VerificationCode_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "AiTool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GithubSnapshot" ADD CONSTRAINT "GithubSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HuggingFaceSnapshot" ADD CONSTRAINT "HuggingFaceSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyActivity" ADD CONSTRAINT "DailyActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SelfProfile" ADD CONSTRAINT "SelfProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisibilitySetting" ADD CONSTRAINT "VisibilitySetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackageSnapshot" ADD CONSTRAINT "PackageSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcidWorkSnapshot" ADD CONSTRAINT "OrcidWorkSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
