import { prisma } from "./db";
import { isPublicPreview } from "./deployment-mode";
import { createDemoProfile } from "./demo-profile";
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
  if (isPublicPreview()) {
    return username === "alexchen" ? createDemoProfile() : null;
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
      toolLights: {
        include: { tool: true },
        orderBy: [{ tier: "desc" }, { tool: { sortOrder: "asc" } }],
      },
      githubSnapshot: true,
      huggingFaceSnapshot: true,
      dailyActivities: {
        orderBy: { date: "asc" },
      },
      selfProfile: true,
      visibilitySetting: true,
    },
  });

  if (!user) return null;

  const allTools = await prisma.aiTool.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const vis = user.visibilitySetting ?? {
    showToolsWall: true,
    showSelfReportedTools: true,
    showGithub: true,
    showHuggingFace: true,
    showMcpServices: true,
    showHeatmap: true,
    showActivityScore: true,
    showBio: true,
    showCity: true,
    showSpecialties: true,
    showProducts: true,
    showAwards: true,
    showSocials: true,
    showCurrentStatus: true,
    allowAgentRead: true,
    showOnLeaderboard: true,
  };

  const bypass = Boolean(options.includeHiddenForOwner);

  const dailyTotals: Record<string, number> = {};
  for (const r of user.dailyActivities) {
    dailyTotals[r.date] = r.githubCount + r.toolVerifyCount + r.hfPublishCount;
  }

  const { currentStreak, activeDays30d } = computeStreakAnd30d(
    dailyTotals,
    formatDateUtc(new Date())
  );

  const visibleToolLights = user.toolLights.filter((tl) => {
    if (!tl.tool.isActive) return false;
    if (bypass) return true;
    if (!vis.showToolsWall || !tl.isPublic) return false;
    if (tl.tier === "SELF_REPORTED" && !vis.showSelfReportedTools) return false;
    return true;
  });

  const verifiedOrSemiToolsCount = user.toolLights.filter(
    (t) => t.tier === "SEMI_VERIFIED" || t.tier === "FULL_VERIFIED"
  ).length;
  const selfReportedToolsCount = user.toolLights.filter(
    (t) => t.tier === "SELF_REPORTED"
  ).length;

  const gh = user.githubSnapshot;
  const hf = user.huggingFaceSnapshot;

  const scoreBreakdown = calculateActivityScore({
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

  const heatmap = buildHeatmapGrid(
    user.dailyActivities.map((d) => ({
      date: d.date,
      githubCount: d.githubCount,
      toolVerifyCount: d.toolVerifyCount,
      hfPublishCount: d.hfPublishCount,
    })),
    formatDateUtc(new Date())
  );

  const ghAccount = user.connectedAccounts.find((a) => a.provider === "GITHUB");
  const hfAccount = user.connectedAccounts.find(
    (a) => a.provider === "HUGGINGFACE"
  );

  const showGithubSection =
    bypass || (vis.showGithub && (ghAccount ? ghAccount.isPublic : true));
  const showHfSection =
    bypass || (vis.showHuggingFace && (hfAccount ? hfAccount.isPublic : true));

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
    selfReported: {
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
      linkedinProfileUrl: self?.linkedinProfileUrl ?? null,
      updatedAt: self?.updatedAt.toISOString() ?? null,
    },
    activity: {
      visibleScore: bypass || vis.showActivityScore,
      visibleHeatmap: bypass || vis.showHeatmap,
      scoreBreakdown,
      currentStreak,
      activeDays30d,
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
        description: t.description,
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
            isOAuthVerified: Boolean(ghAccount?.encryptedAccessToken),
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
            isOAuthVerified: Boolean(hfAccount?.encryptedAccessToken),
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
