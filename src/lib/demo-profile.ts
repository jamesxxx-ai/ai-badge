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
    { name: "mcp-playground", stars: 864, language: "TypeScript", description: "Example project · Connecting tools and agents" },
    { name: "agent-notebook", stars: 492, language: "Python", description: "Example project · AI agent experiments and findings" },
    { name: "tiny-rag", stars: 286, language: "Python", description: "Example project · Building a lightweight knowledge base" },
  ].map(r => ({ ...r, fullName: `demo/${r.name}`, url: "https://github.com/topics/artificial-intelligence", forks: 12,
    topics: ["ai", "agents"], isAiRelated: true, isMcpServer: r.name.startsWith("mcp"),
    matchedAiSignals: ["Example classification"], matchedMcpSignals: ["Example classification"] }));
  return {
    creationEvidence: {} as import("./creation-evidence").CreationEvidenceMap,
    user: { id: "public-demo", username: "alexchen", displayName: "Alex Chen", avatarUrl: "/demo-avatar.svg", role: "USER", createdAt: timestamp },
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
          id: "b4c09561-a722-423f-9469-113f454ccfd1", kind: "SKILL", title: "Research Brief (Example)",
          description: "Turn a research question into a brief with verifiable sources, key findings and open questions.",
          agents: ["Agents that support Agent Skills"], url: "", isPublic: true,
          delivery: "INLINE", format: "MARKDOWN", trigger: "When you need to verify and organize research material", runtime: "An agent that can read text", inputs: "Topic, time range and source material", outputs: "A research brief with sources", dependencies: "The agent must provide its own search capability when external sources are needed",
          content: "# Research Brief\n\n1. Confirm the research topic, time range and intended audience.\n2. Review primary sources and record their URLs and publication dates.\n3. Separate facts, inferences and unknowns. Never invent citations.\n4. Present key findings, an evidence table, disagreements and next steps.\n\nThis is an example skill for demonstrating the interface.",
          instructions: "Download SKILL.md and import it using your agent’s skill installation method. This example contains text instructions only, with no scripts or attachments.",
        },
        {
          id: "b4c09561-a722-423f-9469-113f454ccfd2", kind: "PROMPT", title: "Signal Filter (Example)",
          description: "Find evidence-backed information in supplied posts and links. Separate facts, opinions and repeated claims.",
          agents: ["Grok"], url: "", isPublic: true,
          delivery: "INLINE", format: "TEXT", trigger: "When you need to identify new information in posts", runtime: "A Grok conversation", inputs: "Topic, date range, post text or links", outputs: "A table of new information and evidence, plus open questions", dependencies: "If links cannot be accessed, the user must provide the original text",
          content: "Analyze the following topic and material:\nTopic: [enter topic]\nDate range: [enter dates]\nMaterial: [paste posts or links]\n\nCreate a table with new information, primary sources, evidence strength and open questions. Do not treat repetition as proof. Clearly label any material you cannot access. End with the three most useful questions for further investigation.",
          instructions: "Copy the template into Grok, replace the bracketed fields and add your source material.",
        },
      ],
      bio: "Turning curiosity into code. Building ideas into products with AI. This example profile uses synthetic data.",
      city: "Shanghai", specialties: ["AI Agents", "Indie development", "MCP", "Open source"], currentStatus: "OPEN_TO_GIGS",
      productLinks: [{ name: "Agent Notebook (Example)", url: "https://github.com/topics/ai-agents", description: "A journal of AI experiments" }],
      hackathonAwards: [{ event: "AI Builder Hackathon (Example)", award: "Best Creative Idea (Synthetic)", year: "2026" }],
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
        clientName: "Synthetic example, not actually verified", clientVersion: null, matchedExpectedClient: false, needsReview: false, reviewStatus: "NONE",
      })),
    },
    github: {
      githubUsername: "demo-builder", profileUrl: "https://github.com/topics/artificial-intelligence", isOAuthVerified: false, verification: emptyAccountEvidence(),
      totalPublicRepos: 18, totalStars: 1642, topRepos: repositories, contributedReposCount: 9,
      contributedReposMethod: "Synthetic example data for interface demonstration only.", mergedExternalPrCount: 14,
      representativePrRepos: [], aiReposCount: 3, aiReposStars: 1642, aiRepos: repositories,
      publishedMcpCount: 1, publishedMcp: repositories.slice(0, 1), syncedAt: timestamp, syncStatus: "SUCCESS", syncError: null,
    },
    huggingFace: {
      hfUsername: "demo-builder", profileUrl: "https://huggingface.co/models", isOAuthVerified: false, verification: emptyAccountEvidence(),
      modelsCount: 2, datasetsCount: 1, spacesCount: 1, totalModelLikes: 180, totalModelDownloads: 12000,
      totalDatasetLikes: 24, totalDatasetDownloads: 800, totalSpaceLikes: 30, topItems: [], syncedAt: timestamp, syncStatus: "SUCCESS",
    },
    services: [
      { id: "demo-service-mcp", title: "MCP Integration Review (Example)", description: "Review read-only tool interfaces, parameters and testing paths. Demonstration only; no real commissions.", tags: ["mcp", "agent"], priceMinMinor: 200000, priceMaxMinor: 500000, currency: "CNY", pricingUnit: "PER_PROJECT", deliveryDaysMin: 3, deliveryDaysMax: 7, availability: "UNAVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "https://github.com/topics/model-context-protocol", isPublic: true, provenance: "SELF_REPORTED" },
      { id: "demo-service-review", title: "Skill Structure Review (Example)", description: "Review purpose, inputs, outputs and declared dependencies. Not a runtime test; no real commissions.", tags: ["skills"], priceMinMinor: null, priceMaxMinor: null, currency: "USD", pricingUnit: "PER_TASK", deliveryDaysMin: 1, deliveryDaysMax: 2, availability: "UNAVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "https://github.com/topics/agent-skills", isPublic: true, provenance: "SELF_REPORTED" },
    ],
    socials: [],
  };
}
