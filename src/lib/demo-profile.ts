import { emptyAccountEvidence } from "./verification-summary";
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
    creationEvidence: {} as import("./creation-evidence").CreationEvidenceMap,
    user: { id: "public-demo", username: "alexchen", displayName: "Alex Chen · 示例人物", avatarUrl: "/demo-avatar.svg", role: "USER", createdAt: timestamp },
    visibility: {
      id: "demo-visibility", userId: "public-demo", updatedAt: new Date(timestamp), fieldOverrides: null,
      showToolsWall: true, showSelfReportedTools: true, showGithub: true, showHuggingFace: true,
      showMcpServices: true, showHeatmap: true, showActivityScore: true, showBio: true,
      showCity: true, showSpecialties: true, showProducts: true, showCreations: true, showAwards: true,
      showSocials: true, showCurrentStatus: true, allowAgentRead: true, showOnLeaderboard: false, discoverable: true, discoverableSince: new Date(timestamp), showServices: true, showUsageStats: true, showDiscoverScore: true,
    },
    selfReported: {
      creations: [
        {
          id: "b4c09561-a722-423f-9469-113f454ccfd1", kind: "SKILL", title: "Research Brief · 研究简报（示例）",
          description: "把一个研究问题拆成可核查的来源、核心发现与待确认事项，整理成简报。",
          agents: ["支持 Agent Skills 的 Agent"], url: "", isPublic: true,
          delivery: "INLINE", format: "MARKDOWN", trigger: "需要核查并整理研究材料时", runtime: "具备文本读取能力的 Agent", inputs: "主题、时间范围和来源材料", outputs: "带来源的研究简报", dependencies: "需要外部资料时，由 Agent 自身提供检索能力",
          content: "# 研究简报\n\n1. 确认研究主题、时间范围和目标读者。\n2. 查阅一手来源，记录链接与发布日期。\n3. 区分事实、推断和未知，不编造引用。\n4. 输出核心结论、证据表、分歧与下一步。\n\n这是用于界面展示的示例 Skill。",
          instructions: "下载 SKILL.md，按目标 Agent 的技能导入方式放入对应目录。此示例仅包含文字步骤，不含脚本或附件。",
        },
        {
          id: "b4c09561-a722-423f-9469-113f454ccfd2", kind: "PROMPT", title: "话题信号筛选（示例）",
          description: "从你提供的帖子和链接中筛选有证据的新信息，区分事实、观点与重复转述。",
          agents: ["Grok"], url: "", isPublic: true,
          delivery: "INLINE", format: "TEXT", trigger: "需要筛选帖子中的新信息时", runtime: "Grok 对话环境", inputs: "主题、日期范围、帖子正文或链接", outputs: "新信息与证据表、待核查问题", dependencies: "若无法访问链接，需用户提供原文",
          content: "请分析以下主题和材料：\n主题：[填写主题]\n时间范围：[填写日期]\n材料：[粘贴帖子或链接]\n\n请按表格输出：新信息、原始来源、证据强弱、待核实的问题。不要把转述次数当作真实性证据；无法访问的材料请明确标记。最后给出最值得继续调查的三个问题。",
          instructions: "复制模板到 Grok，替换方括号中的内容，并补充你的材料。",
        },
      ],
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
      githubUsername: "demo-builder", profileUrl: "https://github.com/topics/artificial-intelligence", isOAuthVerified: false, verification: emptyAccountEvidence(),
      totalPublicRepos: 18, totalStars: 1642, topRepos: repositories, contributedReposCount: 9,
      contributedReposMethod: "合成示例数据，仅用于展示界面。", mergedExternalPrCount: 14,
      representativePrRepos: [], aiReposCount: 3, aiReposStars: 1642, aiRepos: repositories,
      publishedMcpCount: 1, publishedMcp: repositories.slice(0, 1), syncedAt: timestamp, syncStatus: "SUCCESS", syncError: null,
    },
    huggingFace: {
      hfUsername: "demo-builder", profileUrl: "https://huggingface.co/models", isOAuthVerified: false, verification: emptyAccountEvidence(),
      modelsCount: 2, datasetsCount: 1, spacesCount: 1, totalModelLikes: 180, totalModelDownloads: 12000,
      totalDatasetLikes: 24, totalDatasetDownloads: 800, totalSpaceLikes: 30, topItems: [], syncedAt: timestamp, syncStatus: "SUCCESS",
    },
    services: [
      { id: "demo-service-mcp", title: "MCP 接入评估（合成示例）", description: "梳理只读工具接口、参数与测试路径。仅用于展示，不接受真实委托。", tags: ["mcp", "agent"], priceMinMinor: 200000, priceMaxMinor: 500000, currency: "CNY", pricingUnit: "PER_PROJECT", deliveryDaysMin: 3, deliveryDaysMax: 7, availability: "UNAVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "https://github.com/topics/model-context-protocol", isPublic: true, provenance: "SELF_REPORTED" },
      { id: "demo-service-review", title: "Skill 结构评审（合成示例）", description: "评审用途、输入输出和依赖声明。非运行测试，不接受真实委托。", tags: ["skills"], priceMinMinor: null, priceMaxMinor: null, currency: "USD", pricingUnit: "PER_TASK", deliveryDaysMin: 1, deliveryDaysMax: 2, availability: "UNAVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "https://github.com/topics/agent-skills", isPublic: true, provenance: "SELF_REPORTED" },
    ],
    socials: [],
  };
}
