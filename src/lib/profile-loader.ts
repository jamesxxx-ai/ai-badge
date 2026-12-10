import { catalogText } from "./catalog-language";
import { loadCreationEvidence } from "./tool-usage";
import { defaultVisibility } from "./visibility";
import { accountEvidence } from "./verification-summary";
import type { PublicService } from "./services-input";
import { prisma } from "./db";
import { isPublicPreview } from "./deployment-mode";
import { createDemoProfile } from "./demo-profile";
import { readAiCreations } from "./ai-creations-input";
import {
  buildHeatmapGrid,
  calculateActivityScore,
  computeStreakAnd30d,
  formatDateUtc,
} from "./activity";
import type { ClassifiedRepo, RepresentativePrRepo } from "./providers/github";

export interface ProductLinkItem {
  name: string;
  url: string;
  description?: string;
}

export interface HackathonAwardItem {
  event: string;
  award: string;
  project?: string;
  year?: string;
  url?: string;
}

export type PublicProfile = NonNullable<Awaited<ReturnType<typeof loadDatabaseProfile>>>;

export async function loadPublicProfileByUsername(
  username: string,
  options: { includeHiddenForOwner?: boolean } = {}
): Promise<PublicProfile | null> {
  if (username === "alexchen") return createDemoProfile();
  if (isPublicPreview()) {
    return null;
  }
  return loadDatabaseProfile(username, options);
}

async function loadDatabaseProfile(
  username: string,
  options: { includeHiddenForOwner?: boolean } = {}
) {
  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      connectedAccounts: true,
      services: { orderBy: { sortOrder: "asc" } },
      toolLights: {
        include: { tool: true },
        orderBy: [{ tier: "desc" }, { tool: { sortOrder: "asc" } }],
      },
      githubSnapshot: true,
      huggingFaceSnapshot: true,
      dailyActivities: {
        orderBy: { date: "asc" },
      },
      verificationCodes: { where: { usedAt: { gte: new Date(Date.now() - 366 * 86400000) } }, select: { usedAt: true, toolId: true } },
      selfProfile: true,
      visibilitySetting: true,
    },
  });

  if (!user) return null;

  const allTools = await prisma.aiTool.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const vis = user.visibilitySetting ?? { ...defaultVisibility, discoverableSince: null };
  const config = await prisma.systemConfig.findUnique({ where: { key: "verification_freshness_days" } });
  const freshnessDays = typeof config?.valueJson === "number" ? Math.min(30, Math.max(1, config.valueJson)) : 7;

  const bypass = Boolean(options.includeHiddenForOwner);

  const ghAccount = user.connectedAccounts.find((a) => a.provider === "GITHUB");
  const hfAccount = user.connectedAccounts.find(
    (a) => a.provider === "HUGGINGFACE"
  );

  const showGithubSection =
    bypass || (vis.showGithub && (ghAccount ? ghAccount.isPublic : true));
  const showHfSection =
    bypass || (vis.showHuggingFace && (hfAccount ? hfAccount.isPublic : true));

  const visibleToolLights = user.toolLights.filter((tl) => {
    if (!tl.tool.isActive) return false;
    if (bypass) return true;
    if (!vis.showToolsWall || !tl.isPublic) return false;
    if (tl.tier === "SELF_REPORTED" && !vis.showSelfReportedTools) return false;
    return true;
  });

  const verifiedOrSemiToolsCount = visibleToolLights.filter(
    (t) => t.tier === "SEMI_VERIFIED" || t.tier === "FULL_VERIFIED"
  ).length;
  const selfReportedToolsCount = visibleToolLights.filter(
    (t) => t.tier === "SELF_REPORTED"
  ).length;

  const gh = showGithubSection && (!ghAccount || ghAccount.username?.toLowerCase() === user.githubSnapshot?.githubUsername.toLowerCase()) ? user.githubSnapshot : null;
  const hf = showHfSection && (!hfAccount || hfAccount.username?.toLowerCase() === user.huggingFaceSnapshot?.hfUsername.toLowerCase()) ? user.huggingFaceSnapshot : null;

  const visibleToolIds = new Set(visibleToolLights.map(t => t.toolId));
  const publicToolCounts: Record<string, number> = {};
  for (const code of user.verificationCodes) {
    if (code.usedAt && visibleToolIds.has(code.toolId)) {
      const date = formatDateUtc(code.usedAt);
      publicToolCounts[date] = (publicToolCounts[date] || 0) + 1;
    }
  }
  const publicDaily = user.dailyActivities.map(r => ({
    date: r.date,
    githubCount: showGithubSection ? r.githubCount : 0,
    hfPublishCount: showHfSection ? r.hfPublishCount : 0,
    toolVerifyCount: bypass ? r.toolVerifyCount : publicToolCounts[r.date] || 0,
  }));
  const dailyTotals = Object.fromEntries(publicDaily.map(r => [r.date, r.githubCount + r.hfPublishCount + r.toolVerifyCount]));
  const { currentStreak, activeDays30d } = computeStreakAnd30d(dailyTotals, formatDateUtc(new Date()));
  const scoreBreakdown = calculateActivityScore({
    verifiedOrSemiToolsCount,
    selfReportedToolsCount,
    aiReposCount: gh?.aiReposCount ?? 0,
    publishedMcpCount: bypass || vis.showMcpServices ? gh?.publishedMcpCount ?? 0 : 0,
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

  const heatmap = buildHeatmapGrid(bypass || vis.showHeatmap ? publicDaily : [], formatDateUtc(new Date()));
  const publicScore = bypass || vis.showActivityScore ? scoreBreakdown : { totalScore: 0, toolsScore: 0, githubScore: 0, hfScore: 0, consistencyScore: 0, formulaSummary: "", details: { toolsFormula: "", githubFormula: "", hfFormula: "", consistencyFormula: "" } };

  const socialAccounts = user.connectedAccounts
    .filter((a) => ["X", "YOUTUBE", "LINKEDIN"].includes(a.provider))
    .filter((a) => bypass || (vis.showSocials && a.isPublic))
    .map((a) => ({
      id: a.id,
      provider: a.provider,
      username: a.username,
      displayName: a.displayName,
      profileUrl:
        a.provider === "LINKEDIN" && user.selfProfile?.linkedinProfileUrl
          ? user.selfProfile.linkedinProfileUrl
          : a.profileUrl,
      avatarUrl: a.avatarUrl,
      metrics: (a.metricsJson ?? {}) as Record<string, unknown>,
      isPublic: a.isPublic,
      lastSyncedAt: a.lastSyncedAt?.toISOString() ?? null,
      lastSyncStatus: a.lastSyncStatus,
      verification: accountEvidence(a, Date.now(), freshnessDays),
      isOAuthVerified: accountEvidence(a, Date.now(), freshnessDays).isOAuthVerified,
    }));

  const self = user.selfProfile;

  return {
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    },
    visibility: vis,
    creationEvidence: await loadCreationEvidence(user.id, readAiCreations(self?.creationsJson, vis.showCreations, bypass), vis.showUsageStats),
    services: user.services.filter(s => bypass || (vis.showServices && s.isPublic)).map(s => ({
      id: s.id, title: s.title, description: s.description, tags: s.tags,
      priceMinMinor: s.priceMinMinor, priceMaxMinor: s.priceMaxMinor, currency: s.currency,
      pricingUnit: s.pricingUnit, deliveryDaysMin: s.deliveryDaysMin, deliveryDaysMax: s.deliveryDaysMax,
      availability: s.availability, availableFrom: s.availableFrom?.toISOString() ?? null,
      contactMethod: s.contactMethod, contactUrl: s.contactUrl ?? "", isPublic: s.isPublic, provenance: "SELF_REPORTED",
    } as PublicService)),
    selfReported: {
      creations: readAiCreations(self?.creationsJson, vis.showCreations, bypass),
      bio: bypass || vis.showBio ? self?.bio ?? null : null,
      city: bypass || vis.showCity ? self?.city ?? null : null,
      specialties:
        bypass || vis.showSpecialties ? self?.specialties ?? [] : [],
      currentStatus:
        bypass || vis.showCurrentStatus
          ? self?.currentStatus ?? "HIDDEN"
          : "HIDDEN",
      productLinks:
        bypass || vis.showProducts
          ? ((self?.productLinksJson ?? []) as unknown as ProductLinkItem[])
          : [],
      hackathonAwards:
        bypass || vis.showAwards
          ? ((self?.hackathonAwardsJson ?? []) as unknown as HackathonAwardItem[])
          : [],
      linkedinProfileUrl: bypass || vis.showSocials ? self?.linkedinProfileUrl ?? null : null,
      updatedAt: self?.updatedAt.toISOString() ?? null,
    },
    activity: {
      visibleScore: bypass || vis.showActivityScore,
      visibleHeatmap: bypass || vis.showHeatmap,
      scoreBreakdown: publicScore,
      currentStreak: bypass || vis.showHeatmap ? currentStreak : 0,
      activeDays30d: bypass || vis.showHeatmap ? activeDays30d : 0,
      heatmap,
    },
    toolsWall: {
      visible: bypass || vis.showToolsWall,
      catalog: allTools.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: t.name,
        vendor: t.vendor,
        category: t.category,
        iconKey: t.iconKey,
        officialUrl: t.officialUrl,
        description: t.description ? catalogText(t.description) : t.description,
        supportsMcp: t.supportsMcp,
        testedStatus: t.testedStatus,
      })),
      lights: visibleToolLights.map((tl) => ({
        id: tl.id,
        toolId: tl.toolId,
        slug: tl.tool.slug,
        name: tl.tool.name,
        iconKey: tl.tool.iconKey,
        officialUrl: tl.tool.officialUrl,
        tier: tl.tier,
        isPublic: tl.isPublic,
        firstLitAt: tl.firstLitAt.toISOString(),
        lastVerifiedAt: tl.lastVerifiedAt?.toISOString() ?? null,
        clientName: tl.clientName,
        clientVersion: tl.clientVersion,
        matchedExpectedClient: tl.matchedExpectedClient,
        needsReview: tl.needsReview,
        reviewStatus: tl.reviewStatus,
      })),
    },
    github:
      showGithubSection && gh
        ? {
            githubUsername: gh.githubUsername,
            profileUrl: gh.profileUrl ?? `https://github.com/${gh.githubUsername}`,
            isOAuthVerified: accountEvidence(ghAccount, Date.now(), freshnessDays).status === "VERIFIED",
            verification: accountEvidence(ghAccount, Date.now(), freshnessDays),
            totalPublicRepos: gh.totalPublicRepos,
            totalStars: gh.totalStars,
            topRepos: (gh.topReposJson ?? []) as unknown as ClassifiedRepo[],
            contributedReposCount: gh.contributedReposCount,
            contributedReposMethod: gh.contributedReposMethod,
            mergedExternalPrCount: gh.mergedExternalPrCount,
            representativePrRepos: (gh.representativePrReposJson ??
              []) as unknown as RepresentativePrRepo[],
            aiReposCount: gh.aiReposCount,
            aiReposStars: gh.aiReposStars,
            aiRepos: (gh.aiReposJson ?? []) as unknown as ClassifiedRepo[],
            publishedMcpCount:
              bypass || vis.showMcpServices ? gh.publishedMcpCount : 0,
            publishedMcp:
              bypass || vis.showMcpServices
                ? ((gh.publishedMcpJson ?? []) as unknown as ClassifiedRepo[])
                : [],
            syncedAt: gh.syncedAt.toISOString(),
            syncStatus: gh.syncStatus,
            syncError: gh.syncError,
          }
        : null,
    huggingFace:
      showHfSection && hf
        ? {
            hfUsername: hf.hfUsername,
            profileUrl: hf.profileUrl ?? `https://huggingface.co/${hf.hfUsername}`,
            isOAuthVerified: accountEvidence(hfAccount, Date.now(), freshnessDays).status === "VERIFIED",
            verification: accountEvidence(hfAccount, Date.now(), freshnessDays),
            modelsCount: hf.modelsCount,
            datasetsCount: hf.datasetsCount,
            spacesCount: hf.spacesCount,
            totalModelLikes: hf.totalModelLikes,
            totalModelDownloads: hf.totalModelDownloads,
            totalDatasetLikes: hf.totalDatasetLikes,
            totalDatasetDownloads: hf.totalDatasetDownloads,
            totalSpaceLikes: hf.totalSpaceLikes,
            topItems: (hf.topItemsJson ?? []) as Array<{
              type: string;
              id: string;
              likes: number;
              downloads: number;
              url: string;
            }>,
            syncedAt: hf.syncedAt.toISOString(),
            syncStatus: hf.syncStatus,
          }
        : null,
    socials: socialAccounts,
  };
}
