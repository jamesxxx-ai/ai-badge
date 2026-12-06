import { prisma } from "../src/lib/db";
import {
  DEFAULT_AI_REPO_RULES,
  DEFAULT_AI_TOOLS,
} from "../src/lib/default-catalog";
import { formatDateUtc, addDaysUtc, calculateActivityScore, computeStreakAnd30d } from "../src/lib/activity";

async function main() {
  // 1. Upsert default AI Tool Catalog
  for (const tool of DEFAULT_AI_TOOLS) {
    await prisma.aiTool.upsert({
      where: { slug: tool.slug },
      create: {
        slug: tool.slug,
        name: tool.name,
        vendor: tool.vendor,
        category: tool.category,
        iconKey: tool.iconKey,
        officialUrl: tool.officialUrl,
        description: tool.description,
        supportsMcp: tool.supportsMcp,
        expectedClientPatterns: tool.expectedClientPatterns,
        mcpSetupGuideJson: tool.mcpSetupGuideJson as unknown as object,
        testedStatus: tool.testedStatus,
        testedNote: tool.testedNote,
        sortOrder: tool.sortOrder,
        isActive: true,
      },
      update: {
        name: tool.name,
        vendor: tool.vendor,
        category: tool.category,
        iconKey: tool.iconKey,
        officialUrl: tool.officialUrl,
        description: tool.description,
        expectedClientPatterns: tool.expectedClientPatterns,
        mcpSetupGuideJson: tool.mcpSetupGuideJson as unknown as object,
        testedStatus: tool.testedStatus,
        testedNote: tool.testedNote,
        sortOrder: tool.sortOrder,
      },
    });
  }

  // 2. Upsert default AI & MCP repository identification rules
  await prisma.systemConfig.upsert({
    where: { key: "ai_repo_rules" },
    create: {
      key: "ai_repo_rules",
      valueJson: DEFAULT_AI_REPO_RULES as unknown as object,
      description: "AI 相关仓库与发布的 MCP 服务识别规则（话题标签、关键词与文件特征）",
    },
    update: {},
  });

  if (process.env.NODE_ENV === "production" || process.env.SEED_LOCAL_DEMO !== "true") {
    console.log("Tool catalog ready; no synthetic accounts created.");
    return;
  }

  // 3. Seed realistic showcase user (@alexchen) if not present yet
  const existingShowcase = await prisma.user.findUnique({
    where: { username: "alexchen" },
  });

  if (!existingShowcase) {
    const user = await prisma.user.create({
      data: {
        username: "alexchen",
        displayName: "Alex Chen · AI Builder",
        avatarUrl: "https://api.dicebear.com/9.x/glass/svg?seed=alexchen",
        role: "ADMIN",
      },
    });

    await prisma.visibilitySetting.create({
      data: { userId: user.id },
    });

    await prisma.selfProfile.create({
      data: {
        userId: user.id,
        bio: "全栈 AI Agent 工程师，专注 MCP 工具链、开源多智能体推理框架与开发者工具。",
        city: "上海 / San Francisco",
        specialties: ["MCP Servers", "AI Agents", "RAG Architecture", "TypeScript", "PyTorch"],
        currentStatus: "OPEN_TO_GIGS",
        linkedinProfileUrl: "https://www.linkedin.com/in/alexchen-ai",
        productLinksJson: [
          {
            name: "MCP Inspector Lite",
            url: "https://github.com/modelcontextprotocol/inspector",
            description: "轻量级远程 Streamable HTTP MCP 调试面板",
          },
          {
            name: "AgentTrace CLI",
            url: "https://github.com/alexchen/agent-trace",
            description: "本地多智能体调用链路可视化分析工具",
          },
        ],
        hackathonAwardsJson: [
          {
            event: "Global AI Agent Hackathon 2026",
            award: "🥇 最佳基础设施奖",
            project: "Zero-Trust MCP Gateway",
            year: "2026",
          },
        ],
      },
    });

    const tools = await prisma.aiTool.findMany();
    const bySlug = new Map(tools.map((t) => [t.slug, t]));

    const now = new Date();
    const semiLit = [
      { slug: "cursor", clientName: "cursor-vscode", clientVersion: "0.49.2" },
      { slug: "claude", clientName: "claude-code", clientVersion: "1.0.24" },
      { slug: "gemini-cli", clientName: "gemini-cli-mcp-client", clientVersion: "0.32.1" },
      { slug: "codex", clientName: "codex-cli", clientVersion: "0.9.0" },
    ];
    for (const item of semiLit) {
      const t = bySlug.get(item.slug);
      if (t) {
        await prisma.toolLightRecord.create({
          data: {
            userId: user.id,
            toolId: t.id,
            tier: "SEMI_VERIFIED",
            isPublic: true,
            firstLitAt: now,
            lastVerifiedAt: now,
            clientName: item.clientName,
            clientVersion: item.clientVersion,
            matchedExpectedClient: true,
            needsReview: false,
            reviewStatus: "NONE",
          },
        });
      }
    }

    const selfLit = ["windsurf", "chatgpt"];
    for (const slug of selfLit) {
      const t = bySlug.get(slug);
      if (t) {
        await prisma.toolLightRecord.create({
          data: {
            userId: user.id,
            toolId: t.id,
            tier: "SELF_REPORTED",
            isPublic: true,
            firstLitAt: now,
          },
        });
      }
    }

    // Connected Social Accounts
    await prisma.connectedAccount.createMany({
      data: [
        {
          userId: user.id,
          provider: "X",
          providerAccountId: "x-demo-1001",
          username: "alexchen_ai",
          displayName: "Alex Chen",
          profileUrl: "https://x.com/alexchen_ai",
          isPublic: true,
          lastSyncedAt: now,
          metricsJson: {
            followersCount: 14820,
            followingCount: 612,
            postsCount: 2340,
          },
        },
        {
          userId: user.id,
          provider: "YOUTUBE",
          providerAccountId: "yt-demo-1001",
          username: "@AlexBuildsAgents",
          displayName: "Alex Builds AI Agents",
          profileUrl: "https://www.youtube.com/@AlexBuildsAgents",
          isPublic: true,
          lastSyncedAt: now,
          metricsJson: {
            subscriberCount: 8450,
            videoCount: 46,
            viewCount: 392100,
          },
        },
        {
          userId: user.id,
          provider: "LINKEDIN",
          providerAccountId: "li-demo-1001",
          username: "Alex Chen",
          displayName: "Alex Chen",
          profileUrl: "https://www.linkedin.com/in/alexchen-ai",
          isPublic: true,
          lastSyncedAt: now,
          metricsJson: {
            ownershipVerified: true,
            method: "Sign In with LinkedIn (OpenID Connect)",
          },
        },
        {
          userId: user.id,
          provider: "GITHUB",
          providerAccountId: "gh-demo-1001",
          username: "alexchen-ai",
          displayName: "Alex Chen",
          profileUrl: "https://github.com/alexchen-ai",
          isPublic: true,
          lastSyncedAt: now,
          metricsJson: {
            totalStars: 1840,
            totalPublicRepos: 28,
            aiReposCount: 7,
            publishedMcpCount: 2,
          },
        },
        {
          userId: user.id,
          provider: "HUGGINGFACE",
          providerAccountId: "hf-demo-1001",
          username: "alexchen",
          displayName: "Alex Chen",
          profileUrl: "https://huggingface.co/alexchen",
          isPublic: true,
          lastSyncedAt: now,
          metricsJson: {
            modelsCount: 3,
            datasetsCount: 2,
            spacesCount: 2,
          },
        },
      ],
    });

    await prisma.githubSnapshot.create({
      data: {
        userId: user.id,
        githubUsername: "alexchen-ai",
        profileUrl: "https://github.com/alexchen-ai",
        totalPublicRepos: 28,
        totalStars: 1842,
        contributedReposCount: 19,
        contributedReposMethod:
          "官方 GitHub GraphQL 口径：优先取 user.repositoriesContributedTo(includeUserRepositories: false)，并与合并进他人公开仓库的 PR 归属仓库去重取并集。",
        mergedExternalPrCount: 14,
        aiReposCount: 7,
        aiReposStars: 1615,
        publishedMcpCount: 2,
        totalLastYearContribs: 946,
        topReposJson: [
          {
            name: "mcp-postgres-guard",
            fullName: "alexchen-ai/mcp-postgres-guard",
            url: "https://github.com/alexchen-ai/mcp-postgres-guard",
            description: "Read-only & schema-aware PostgreSQL MCP server with row-level masking",
            stars: 864,
            forks: 72,
            language: "TypeScript",
            topics: ["mcp", "mcp-server", "ai", "postgresql", "llm"],
            isAiRelated: true,
            isMcpServer: true,
            matchedAiSignals: ["topic:mcp", "topic:ai"],
            matchedMcpSignals: ["topic:mcp-server", "name:mcp-"],
          },
          {
            name: "agentic-rag-bench",
            fullName: "alexchen-ai/agentic-rag-bench",
            url: "https://github.com/alexchen-ai/agentic-rag-bench",
            description: "Evaluation harness for multi-step LLM agent retrieval workflows",
            stars: 492,
            forks: 48,
            language: "Python",
            topics: ["llm", "rag", "agent", "benchmark"],
            isAiRelated: true,
            isMcpServer: false,
            matchedAiSignals: ["topic:llm", "topic:rag", "topic:agent"],
            matchedMcpSignals: [],
          },
          {
            name: "browser-diff-mcp",
            fullName: "alexchen-ai/browser-diff-mcp",
            url: "https://github.com/alexchen-ai/browser-diff-mcp",
            description: "Visual regression Model Context Protocol server for UI coding agents",
            stars: 259,
            forks: 19,
            language: "TypeScript",
            topics: ["mcp", "model-context-protocol", "playwright"],
            isAiRelated: true,
            isMcpServer: true,
            matchedAiSignals: ["topic:mcp"],
            matchedMcpSignals: ["topic:mcp", "name:-mcp"],
          },
          {
            name: "prompt-ast",
            fullName: "alexchen-ai/prompt-ast",
            url: "https://github.com/alexchen-ai/prompt-ast",
            description: "Composable typed prompt templates with token budget estimation",
            stars: 142,
            forks: 11,
            language: "TypeScript",
            topics: ["llm", "prompt-engineering"],
            isAiRelated: true,
            isMcpServer: false,
            matchedAiSignals: ["topic:llm"],
            matchedMcpSignals: [],
          },
          {
            name: "tiny-kv-edge",
            fullName: "alexchen-ai/tiny-kv-edge",
            url: "https://github.com/alexchen-ai/tiny-kv-edge",
            description: "Zero-dependency edge cache utility for Workers & Next.js",
            stars: 85,
            forks: 6,
            language: "TypeScript",
            topics: ["edge", "cache"],
            isAiRelated: false,
            isMcpServer: false,
            matchedAiSignals: [],
            matchedMcpSignals: [],
          },
        ],
        aiReposJson: [
          {
            name: "mcp-postgres-guard",
            fullName: "alexchen-ai/mcp-postgres-guard",
            url: "https://github.com/alexchen-ai/mcp-postgres-guard",
            description: "Read-only & schema-aware PostgreSQL MCP server",
            stars: 864,
            language: "TypeScript",
            topics: ["mcp", "ai"],
            isAiRelated: true,
            isMcpServer: true,
          },
          {
            name: "agentic-rag-bench",
            fullName: "alexchen-ai/agentic-rag-bench",
            url: "https://github.com/alexchen-ai/agentic-rag-bench",
            description: "Evaluation harness for multi-step LLM agent retrieval workflows",
            stars: 492,
            language: "Python",
            topics: ["llm", "rag", "agent"],
            isAiRelated: true,
            isMcpServer: false,
          },
        ],
        publishedMcpJson: [
          {
            name: "mcp-postgres-guard",
            fullName: "alexchen-ai/mcp-postgres-guard",
            url: "https://github.com/alexchen-ai/mcp-postgres-guard",
            description: "Read-only & schema-aware PostgreSQL MCP server with row-level masking",
            stars: 864,
            language: "TypeScript",
            topics: ["mcp", "mcp-server"],
          },
          {
            name: "browser-diff-mcp",
            fullName: "alexchen-ai/browser-diff-mcp",
            url: "https://github.com/alexchen-ai/browser-diff-mcp",
            description: "Visual regression Model Context Protocol server for UI coding agents",
            stars: 259,
            language: "TypeScript",
            topics: ["mcp", "model-context-protocol"],
          },
        ],
        representativePrReposJson: [
          {
            fullName: "modelcontextprotocol/typescript-sdk",
            url: "https://github.com/modelcontextprotocol/typescript-sdk",
            stars: 12400,
            mergedPrCount: 3,
            samplePrTitle: "fix(streamableHttp): preserve session header on stateless edge runtimes",
            samplePrUrl: "https://github.com/modelcontextprotocol/typescript-sdk/pulls",
          },
          {
            fullName: "vercel/ai",
            url: "https://github.com/vercel/ai",
            stars: 14800,
            mergedPrCount: 2,
            samplePrTitle: "feat(mcp): add tool schema validation helper",
            samplePrUrl: "https://github.com/vercel/ai/pulls",
          },
          {
            fullName: "langchain-ai/langgraphjs",
            url: "https://github.com/langchain-ai/langgraphjs",
            stars: 3200,
            mergedPrCount: 2,
            samplePrTitle: "docs: clarify checkpoint serialization options",
            samplePrUrl: "https://github.com/langchain-ai/langgraphjs/pulls",
          },
        ],
        syncedAt: now,
      },
    });

    await prisma.huggingFaceSnapshot.create({
      data: {
        userId: user.id,
        hfUsername: "alexchen",
        profileUrl: "https://huggingface.co/alexchen",
        modelsCount: 3,
        datasetsCount: 2,
        spacesCount: 2,
        totalModelLikes: 186,
        totalModelDownloads: 42800,
        totalDatasetLikes: 94,
        totalDatasetDownloads: 15300,
        totalSpaceLikes: 78,
        topItemsJson: [
          {
            type: "model",
            id: "alexchen/Qwen2.5-Coder-7B-MCP-ToolCall",
            likes: 128,
            downloads: 34200,
            url: "https://huggingface.co/alexchen/Qwen2.5-Coder-7B-MCP-ToolCall",
          },
          {
            type: "dataset",
            id: "alexchen/mcp-tool-trajectories-10k",
            likes: 76,
            downloads: 12900,
            url: "https://huggingface.co/datasets/alexchen/mcp-tool-trajectories-10k",
          },
          {
            type: "space",
            id: "alexchen/MCP-Playground",
            likes: 61,
            downloads: 0,
            url: "https://huggingface.co/spaces/alexchen/MCP-Playground",
          },
        ],
        syncedAt: now,
      },
    });

    // Seed 240 days of realistic daily activity including a 12-day active streak up to today
    const todayStr = formatDateUtc(now);
    const dailyTotals: Record<string, number> = {};
    const rowsToCreate = [];

    for (let i = 0; i < 320; i++) {
      const dateStr = addDaysUtc(todayStr, -i);
      const isRecentStreak = i < 12;
      const pseudo = (i * 37 + 13) % 10;
      const ghC = isRecentStreak ? (i % 4) + 2 : pseudo >= 4 ? (pseudo - 2) : 0;
      const tvC = i === 0 ? 2 : i === 4 || i === 11 ? 1 : 0;
      const hfC = i === 2 || i === 18 || i === 45 ? 1 : 0;
      const total = ghC + tvC + hfC;
      if (total > 0) {
        dailyTotals[dateStr] = total;
        rowsToCreate.push({
          userId: user.id,
          date: dateStr,
          githubCount: ghC,
          toolVerifyCount: tvC,
          hfPublishCount: hfC,
          totalCount: total,
        });
      }
    }

    await prisma.dailyActivity.createMany({ data: rowsToCreate });

    const { currentStreak, activeDays30d } = computeStreakAnd30d(dailyTotals, todayStr);
    const score = calculateActivityScore({
      verifiedOrSemiToolsCount: 4,
      selfReportedToolsCount: 2,
      aiReposCount: 7,
      publishedMcpCount: 2,
      totalGithubStars: 1842,
      mergedExternalPrCount: 14,
      hfModelsCount: 3,
      hfDatasetsCount: 2,
      hfSpacesCount: 2,
      hfTotalDownloads: 58100,
      hfTotalLikes: 358,
      activeDays30d,
      currentStreak,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        activityScore: score.totalScore,
        currentStreak,
        activeDays30d,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("Seed error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
