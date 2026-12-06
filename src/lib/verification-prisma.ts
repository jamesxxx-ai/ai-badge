import { prisma } from "./db";
import type { Prisma } from "@prisma/client";
import { sha256Hex } from "./crypto";
import {
  calculateActivityScore,
  computeStreakAnd30d,
  formatDateUtc,
} from "./activity";
import type { VerificationStore } from "./verification";

export async function recomputeUserActivityInDb(userId: string, db: Prisma.TransactionClient = prisma) {
  const [toolLights, gh, hf, dailyRows] = await Promise.all([
    db.toolLightRecord.findMany({ where: { userId } }),
    db.githubSnapshot.findUnique({ where: { userId } }),
    db.huggingFaceSnapshot.findUnique({ where: { userId } }),
    db.dailyActivity.findMany({ where: { userId } }),
  ]);

  const dailyTotals: Record<string, number> = {};
  for (const row of dailyRows) {
    dailyTotals[row.date] =
      row.githubCount + row.toolVerifyCount + row.hfPublishCount;
  }

  const { currentStreak, activeDays30d } = computeStreakAnd30d(
    dailyTotals,
    formatDateUtc(new Date())
  );

  const verifiedOrSemiToolsCount = toolLights.filter(
    (t) => t.tier === "SEMI_VERIFIED" || t.tier === "FULL_VERIFIED"
  ).length;
  const selfReportedToolsCount = toolLights.filter(
    (t) => t.tier === "SELF_REPORTED"
  ).length;

  const breakdown = calculateActivityScore({
    verifiedOrSemiToolsCount,
    selfReportedToolsCount,
    aiReposCount: gh?.aiReposCount ?? 0,
    publishedMcpCount: gh?.publishedMcpCount ?? 0,
    totalGithubStars: gh?.totalStars ?? 0,
    mergedExternalPrCount: gh?.mergedExternalPrCount ?? 0,
    hfModelsCount: hf?.modelsCount ?? 0,
    hfDatasetsCount: hf?.datasetsCount ?? 0,
    hfSpacesCount: hf?.spacesCount ?? 0,
    hfTotalDownloads:
      (hf?.totalModelDownloads ?? 0) + (hf?.totalDatasetDownloads ?? 0),
    hfTotalLikes:
      (hf?.totalModelLikes ?? 0) +
      (hf?.totalDatasetLikes ?? 0) +
      (hf?.totalSpaceLikes ?? 0),
    activeDays30d,
    currentStreak,
  });

  await db.user.update({
    where: { id: userId },
    data: {
      activityScore: breakdown.totalScore,
      currentStreak,
      activeDays30d,
    },
  });

  return { breakdown, currentStreak, activeDays30d };
}

export const prismaVerificationStore: VerificationStore = {
  async rateLimit({ key, limit, windowMs, nowMs = Date.now() }) {
    const window = Math.floor(nowMs / windowMs);
    const resetAtMs = (window + 1) * windowMs;
    const row = await prisma.verificationRateBucket.upsert({
      where: { key: `${key}:${window}` },
      create: { key: `${key}:${window}`, count: 1, expiresAt: new Date(resetAtMs) },
      update: { count: { increment: 1 } },
    });
    // Expired buckets are removed by the authenticated daily maintenance job.
    return { allowed: row.count <= limit, remaining: Math.max(0, limit - row.count), retryAfterSec: row.count > limit ? Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000)) : 0, resetAtMs };
  },
  async recordRejectedClient(codeId, clientName, clientVersion) {
    await prisma.verificationCode.updateMany({ where: { id: codeId, usedAt: null }, data: { clientName, clientVersion, matchedExpectedClient: false, needsReview: true } });
  },
  async findToolByIdOrSlug(idOrSlug: string) {
    const tool = await prisma.aiTool.findFirst({
      where: {
        isActive: true,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });
    if (!tool) return null;
    return {
      id: tool.id,
      slug: tool.slug,
      name: tool.name,
      supportsMcp: tool.supportsMcp,
      expectedClientPatterns: tool.expectedClientPatterns,
      mcpSetupGuideJson: tool.mcpSetupGuideJson,
    };
  },

  async createCode({ code, userId, toolId, expiresAt }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const now = new Date();
      await tx.verificationCode.updateMany({ where: { userId, toolId, usedAt: null, expiresAt: { gt: now } }, data: { expiresAt: now } });
      const created = await tx.verificationCode.create({ data: { code: sha256Hex(code), userId, toolId, expiresAt } });
      return { id: created.id, code, expiresAt: created.expiresAt };
    });
  },

  async findCodeWithRelations(code: string) {
    const found = await prisma.verificationCode.findUnique({
      where: { code: sha256Hex(code) },
      include: {
        tool: true,
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
      },
    });
    if (!found) return null;
    return {
      id: found.id,
      code,
      userId: found.userId,
      toolId: found.toolId,
      expiresAt: found.expiresAt,
      usedAt: found.usedAt,
      user: found.user,
      tool: {
        id: found.tool.id,
        slug: found.tool.slug,
        name: found.tool.name,
        supportsMcp: found.tool.isActive && found.tool.supportsMcp,
        expectedClientPatterns: found.tool.expectedClientPatterns,
        mcpSetupGuideJson: found.tool.mcpSetupGuideJson,
      },
    };
  },

  async consumeCodeAndLightTool({
    codeId,
    userId,
    toolId,
    now,
    clientName,
    clientVersion,
    protocolVersion,
    userAgent,
    ipHash,
    matchedExpectedClient,
    needsReview,
  }) {
    const todayStr = formatDateUtc(now);

    const txResult = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      // Atomic single-use check & mark
      const updated = await tx.verificationCode.updateMany({
        where: {
          id: codeId,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          usedAt: now,
          clientName,
          clientVersion,
          protocolVersion,
          userAgent,
          ipHash,
          matchedExpectedClient,
          needsReview,
        },
      });

      if (updated.count === 0) {
        return { consumed: false, lastVerifiedAt: now };
      }

      const existingLight = await tx.toolLightRecord.findUnique({
        where: { userId_toolId: { userId, toolId } },
      });

      // Preserve FULL_VERIFIED if Phase 2 official verification was ever present; otherwise upgrade to SEMI_VERIFIED
      const nextTier =
        existingLight?.tier === "FULL_VERIFIED"
          ? "FULL_VERIFIED"
          : "SEMI_VERIFIED";

      await tx.toolLightRecord.upsert({
        where: { userId_toolId: { userId, toolId } },
        create: {
          userId,
          toolId,
          tier: nextTier,
          isPublic: true,
          firstLitAt: now,
          lastVerifiedAt: now,
          clientName,
          clientVersion,
          matchedExpectedClient,
          needsReview,
          reviewStatus: needsReview ? "PENDING" : "NONE",
        },
        update: {
          tier: nextTier,
          lastVerifiedAt: now,
          clientName,
          clientVersion,
          matchedExpectedClient,
          needsReview,
          reviewStatus: needsReview ? "PENDING" : "NONE",
        },
      });

      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date: todayStr } },
        create: {
          userId,
          date: todayStr,
          githubCount: 0,
          toolVerifyCount: 1,
          hfPublishCount: 0,
          totalCount: 1,
        },
        update: {
          toolVerifyCount: { increment: 1 },
          totalCount: { increment: 1 },
        },
      });

      await recomputeUserActivityInDb(userId, tx);
      return { consumed: true, lastVerifiedAt: now };
    });


    if (txResult.consumed) { const { refreshSearchIndex } = await import("./search-index"); await refreshSearchIndex(userId); }
    return txResult;
  },
};
