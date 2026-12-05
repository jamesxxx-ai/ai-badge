import type { PublicProfile } from "./profile-loader";
import { DEFAULT_AI_TOOLS } from "./default-catalog";
import { addDaysUtc, buildHeatmapGrid, calculateActivityScore, computeStreakAnd30d } from "./activity";

/** Synthetic, deterministic showcase. Never evidence of a real person's activity. */
export function createDemoProfile(): PublicProfile {
  const today = "2026-12-05";
  const timestamp = `${today}T00:00:00.000Z`;
  const days = Array.from({ length: 365 }, (_, i) => ({
    date: addDaysUtc(today, i - 364),
    githubCount: i % 11 === 0 ? 0 : (i * 7 + 3) % 14,
    toolVerifyCount: i % 9 === 0 ? 1 : 0,
    hfPublishCount: i % 71 === 0 ? 1 : 0,
  }));
  const streak = computeStreakAnd30d(Object.fromEntries(days.map(d => [d.date, d.githubCount + d.toolVerifyCount + d.hfPublishCount])), today);
  const catalog = DEFAULT_AI_TOOLS.map(t => ({
    id: `demo-${t.slug}`, slug: t.slug, name: t.name, vendor: t.vendor,
    category: t.category, iconKey: t.iconKey, officialUrl: t.officialUrl,
    description: t.description, supportsMcp: t.supportsMcp, testedStatus: "NOT_TESTED",
  }));
  const repositories = [
    { name: "mcp-playground", stars: 864, language: "TypeScript", description: "示例项目 · 探索工具与 Agent 的连接方式" },
    { name: "agent-notebook", stars: 492, language: "Python", description: "示例项目 · 记录 AI Agent 的实验与发现" },
    { name: "tiny-rag", stars: 286, language: "Python", description: "示例项目 · 从零构建一个轻量知识库" },
  ].map(r => ({ ...r, fullName: `demo/${r.name}`, url: "https://github.com/topics/artificial-intelligence", forks: 12,
    topics: ["ai", "agents"], isAiRelated: true, isMcpServer: r.name.startsWith("mcp"),
    matchedAiSignals: ["示例分类"], matchedMcpSignals: ["示例分类"] }));
  return {
    user: { id: "public-demo", username: "alexchen", displayName: "Alex Chen · 示例人物", avatarUrl: "/demo-avatar.svg", role: "USER", createdAt: timestamp },
    visibility: {
      id: "demo-visibility", userId: "public-demo", updatedAt: new Date(timestamp), fieldOverrides: null,
      showToolsWall: true, showSelfReportedTools: true, showGithub: true, showHuggingFace: true,
      showMcpServices: true, showHeatmap: true, showActivityScore: true, showBio: true,
      showCity: true, showSpecialties: true, showProducts: true, showAwards: true,
      showSocials: true, showCurrentStatus: true, allowAgentRead: false, showOnLeaderboard: false,
    },
    selfReported: {
      bio: "把好奇心写进代码，用 AI 把想法变成产品。这里是一张由合成数据组成的示例名片。",
      city: "上海", specialties: ["AI Agents", "独立开发", "MCP", "开源"], currentStatus: "OPEN_TO_GIGS",
      productLinks: [{ name: "Agent Notebook（示例）", url: "https://github.com/topics/ai-agents", description: "记录每一次 AI 探索" }],
      hackathonAwards: [{ event: "AI Builder Hackathon（示例）", award: "最佳创意奖（合成数据）", year: "2026" }],
      linkedinProfileUrl: null, updatedAt: timestamp,
    },
    activity: {
      visibleScore: true, visibleHeatmap: true, ...streak, heatmap: buildHeatmapGrid(days, today),
      scoreBreakdown: calculateActivityScore({ verifiedOrSemiToolsCount: 4, selfReportedToolsCount: 2,
        aiReposCount: 3, publishedMcpCount: 1, totalGithubStars: 1642, mergedExternalPrCount: 14,
        hfModelsCount: 2, hfDatasetsCount: 1, hfSpacesCount: 1, hfTotalDownloads: 12800, hfTotalLikes: 234, ...streak }),
    },
    toolsWall: {
      visible: true, catalog,
      lights: catalog.filter(t => ["cursor", "claude", "codex", "gemini-cli", "chatgpt", "windsurf"].includes(t.slug)).map(t => ({
        id: `light-${t.slug}`, toolId: t.id, slug: t.slug, name: t.name, iconKey: t.iconKey, officialUrl: t.officialUrl,
        tier: ["chatgpt", "windsurf"].includes(t.slug) ? "SELF_REPORTED" : "SEMI_VERIFIED",
        isPublic: true, firstLitAt: timestamp, lastVerifiedAt: timestamp,
        clientName: "合成示例，未进行实际验证", clientVersion: null, matchedExpectedClient: false, needsReview: false, reviewStatus: "NONE",
      })),
    },
    github: {
      githubUsername: "demo-builder", profileUrl: "https://github.com/topics/artificial-intelligence", isOAuthVerified: false,
      totalPublicRepos: 18, totalStars: 1642, topRepos: repositories, contributedReposCount: 9,
      contributedReposMethod: "合成示例数据，仅用于展示界面。", mergedExternalPrCount: 14,
      representativePrRepos: [], aiReposCount: 3, aiReposStars: 1642, aiRepos: repositories,
      publishedMcpCount: 1, publishedMcp: repositories.slice(0, 1), syncedAt: timestamp, syncStatus: "SUCCESS", syncError: null,
    },
    huggingFace: {
      hfUsername: "demo-builder", profileUrl: "https://huggingface.co/models", isOAuthVerified: false,
      modelsCount: 2, datasetsCount: 1, spacesCount: 1, totalModelLikes: 180, totalModelDownloads: 12000,
      totalDatasetLikes: 24, totalDatasetDownloads: 800, totalSpaceLikes: 30, topItems: [], syncedAt: timestamp, syncStatus: "SUCCESS",
    },
    socials: [],
  };
}
