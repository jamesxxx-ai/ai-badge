import { describe, it, expect, beforeEach } from "vitest";
import {
  issueToolVerificationCode,
  verifyToolCodeViaMcp,
  VerificationError,
  VERIFICATION_CODE_TTL_MS,
  type VerificationStore,
  type StoredVerificationCode,
} from "../src/lib/verification";
import { resetRateLimitBuckets } from "../src/lib/rate-limit";
import {
  calculateActivityScore,
  computeStreakAnd30d,
  buildHeatmapGrid,
} from "../src/lib/activity";
import { handleMcpJsonRpcMessage, resolveMcpSessionHeader } from "../src/lib/mcp-protocol";
import { encryptSecret, decryptSecret } from "../src/lib/crypto";
import { classifyRepository } from "../src/lib/providers/github";
import { DEFAULT_AI_REPO_RULES } from "../src/lib/default-catalog";

function createInMemoryVerificationStore(): VerificationStore & {
  lights: Map<
    string,
    {
      tier: string;
      firstLitAt: Date;
      lastVerifiedAt: Date;
      clientName: string | null;
      needsReview: boolean;
    }
  >;
} {
  const tools = [
    {
      id: "tool-cursor",
      slug: "cursor",
      name: "Cursor",
      supportsMcp: true,
      expectedClientPatterns: ["cursor", "cursor-vscode"],
      mcpSetupGuideJson: { url: "{{MCP_URL}}" },
    },
    {
      id: "tool-gemini",
      slug: "gemini-cli",
      name: "Gemini CLI",
      supportsMcp: true,
      expectedClientPatterns: ["gemini", "gemini-cli-mcp-client"],
      mcpSetupGuideJson: { httpUrl: "{{MCP_URL}}" },
    },
  ];

  const codes = new Map<string, StoredVerificationCode>();
  const lights = new Map<
    string,
    {
      tier: string;
      firstLitAt: Date;
      lastVerifiedAt: Date;
      clientName: string | null;
      needsReview: boolean;
    }
  >();

  return {
    lights,
    async findToolByIdOrSlug(idOrSlug: string) {
      return (
        tools.find((t) => t.id === idOrSlug || t.slug === idOrSlug) ?? null
      );
    },
    async createCode({ code, userId, toolId, expiresAt }) {
      const tool = tools.find((t) => t.id === toolId)!;
      const entry: StoredVerificationCode = {
        id: `id-${code}`,
        code,
        userId,
        toolId,
        expiresAt,
        usedAt: null,
        tool,
        user: {
          id: userId,
          username: "tester",
          displayName: "AI Tester",
        },
      };
      codes.set(code, entry);
      return { id: entry.id, code, expiresAt };
    },
    async findCodeWithRelations(code: string) {
      return codes.get(code) ?? null;
    },
    async consumeCodeAndLightTool({
      code,
      userId,
      toolId,
      now,
      clientName,
      needsReview,
    }) {
      const rec = codes.get(code);
      if (!rec || rec.usedAt !== null || rec.expiresAt.getTime() <= now.getTime()) {
        return { consumed: false, lastVerifiedAt: now };
      }
      rec.usedAt = now;
      const key = `${userId}:${toolId}`;
      const prev = lights.get(key);
      lights.set(key, {
        tier: "SEMI_VERIFIED",
        firstLitAt: prev?.firstLitAt ?? now,
        lastVerifiedAt: now,
        clientName,
        needsReview,
      });
      return { consumed: true, lastVerifiedAt: now };
    },
  };
}

describe("AI Badge Verification Engine (Generation, Expiry, Single-Use, Rate Limit, Review)", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("generates a 10-minute code and lights up tool when clientInfo matches", async () => {
    const store = createInMemoryVerificationStore();
    const t0 = new Date("2026-12-05T10:00:00.000Z");

    const issued = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "cursor",
      now: t0,
      appUrl: "https://badge.example.com",
    });

    expect(issued.code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(issued.mcpUrl).toBe("https://badge.example.com/api/mcp");
    expect(issued.promptInstruction).toContain(issued.code);
    expect(new Date(issued.expiresAt).getTime() - t0.getTime()).toBe(
      VERIFICATION_CODE_TTL_MS
    );

    const verified = await verifyToolCodeViaMcp(store, {
      rawCode: issued.code.toLowerCase().replace("-", ""), // also tests input normalization
      clientName: "cursor-vscode",
      clientVersion: "0.50.1",
      ip: "203.0.113.5",
      now: new Date(t0.getTime() + 60_000),
    });

    expect(verified.success).toBe(true);
    expect(verified.tier).toBe("SEMI_VERIFIED");
    expect(verified.matchedExpectedClient).toBe(true);
    expect(verified.needsReview).toBe(false);
  });

  it("rejects expired verification codes after 10 minutes", async () => {
    const store = createInMemoryVerificationStore();
    const t0 = new Date("2026-12-05T10:00:00.000Z");

    const issued = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "cursor",
      now: t0,
    });

    const afterExpiry = new Date(t0.getTime() + VERIFICATION_CODE_TTL_MS + 1000);

    await expect(
      verifyToolCodeViaMcp(store, {
        rawCode: issued.code,
        clientName: "cursor-vscode",
        now: afterExpiry,
      })
    ).rejects.toMatchObject({
      code: "CODE_EXPIRED",
      status: 410,
    });
  });

  it("enforces strict single-use and rejects replay of an already used code", async () => {
    const store = createInMemoryVerificationStore();
    const t0 = new Date("2026-12-05T10:00:00.000Z");

    const issued = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "gemini-cli",
      now: t0,
    });

    const first = await verifyToolCodeViaMcp(store, {
      rawCode: issued.code,
      clientName: "gemini-cli-mcp-client",
      clientVersion: "0.32.1",
      now: new Date(t0.getTime() + 5_000),
    });
    expect(first.success).toBe(true);

    await expect(
      verifyToolCodeViaMcp(store, {
        rawCode: issued.code,
        clientName: "gemini-cli-mcp-client",
        now: new Date(t0.getTime() + 10_000),
      })
    ).rejects.toMatchObject({
      code: "CODE_ALREADY_USED",
      status: 409,
    });
  });

  it("still lights up tool when clientInfo mismatches, while marking needsReview=true", async () => {
    const store = createInMemoryVerificationStore();
    const t0 = new Date("2026-12-05T10:00:00.000Z");

    const issued = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "cursor",
      now: t0,
    });

    const res = await verifyToolCodeViaMcp(store, {
      rawCode: issued.code,
      clientName: "mcporter",
      clientVersion: "0.7.3",
      now: new Date(t0.getTime() + 3_000),
    });

    expect(res.success).toBe(true);
    expect(res.tier).toBe("SEMI_VERIFIED");
    expect(res.matchedExpectedClient).toBe(false);
    expect(res.needsReview).toBe(true);
    expect(store.lights.get("u1:tool-cursor")?.needsReview).toBe(true);
  });

  it("updates only lastVerifiedAt when re-verifying the same tool with a new code", async () => {
    const store = createInMemoryVerificationStore();
    const t1 = new Date("2026-12-05T10:00:00.000Z");
    const t2 = new Date("2026-12-05T12:00:00.000Z");

    const code1 = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "cursor",
      now: t1,
    });
    await verifyToolCodeViaMcp(store, {
      rawCode: code1.code,
      clientName: "cursor-vscode",
      now: t1,
    });

    const firstLit = store.lights.get("u1:tool-cursor")!.firstLitAt;

    const code2 = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "cursor",
      now: t2,
    });
    await verifyToolCodeViaMcp(store, {
      rawCode: code2.code,
      clientName: "cursor-vscode",
      now: t2,
    });

    const updated = store.lights.get("u1:tool-cursor")!;
    expect(updated.firstLitAt.toISOString()).toBe(firstLit.toISOString());
    expect(updated.lastVerifiedAt.toISOString()).toBe(t2.toISOString());
  });

  it("enforces rate limits on both code generation and MCP verification attempts", async () => {
    const store = createInMemoryVerificationStore();
    const now = new Date("2026-12-05T10:00:00.000Z");

    // 10 code generations within 1 minute succeed, 11th is rate-limited (HTTP 429)
    for (let i = 0; i < 10; i++) {
      await issueToolVerificationCode(store, {
        userId: "spam-user",
        toolIdOrSlug: "cursor",
        now,
      });
    }

    await expect(
      issueToolVerificationCode(store, {
        userId: "spam-user",
        toolIdOrSlug: "cursor",
        now,
      })
    ).rejects.toBeInstanceOf(VerificationError);

    await expect(
      issueToolVerificationCode(store, {
        userId: "spam-user",
        toolIdOrSlug: "cursor",
        now,
      })
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });

    // Brute-force MCP verify attempts from same IP: 15 attempts allowed, 16th rate-limited
    for (let i = 0; i < 15; i++) {
      await verifyToolCodeViaMcp(store, {
        rawCode: "XXXX-YYYY",
        ip: "198.51.100.99",
        now,
      }).catch(() => {});
    }

    await expect(
      verifyToolCodeViaMcp(store, {
        rawCode: "XXXX-YYYY",
        ip: "198.51.100.99",
        now,
      })
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });
  });
});

describe("MCP Streamable HTTP Handshake & Activity Score Formula", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("completes full MCP initialize -> signed Mcp-Session-Id -> tools/call verify handshake", async () => {
    const store = createInMemoryVerificationStore();
    const issued = await issueToolVerificationCode(store, {
      userId: "u1",
      toolIdOrSlug: "gemini-cli",
    });

    const initOut = await handleMcpJsonRpcMessage(
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-11-25",
          capabilities: {},
          clientInfo: { name: "gemini-cli-mcp-client", version: "0.32.1" },
        },
      },
      { store, session: null }
    );

    expect(initOut.newSessionToken).toBeTruthy();
    const decodedSession = resolveMcpSessionHeader(initOut.newSessionToken);
    expect(decodedSession?.clientName).toBe("gemini-cli-mcp-client");

    const callOut = await handleMcpJsonRpcMessage(
      {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "verify",
          arguments: { code: issued.code },
        },
      },
      { store, session: decodedSession }
    );

    const result = callOut.response?.result as {
      isError: boolean;
      structuredContent: { matchedExpectedClient: boolean; toolSlug: string };
    };
    expect(result.isError).toBe(false);
    expect(result.structuredContent.matchedExpectedClient).toBe(true);
    expect(result.structuredContent.toolSlug).toBe("gemini-cli");
  });

  it("calculates transparent AI Activity Score, caps each dimension, and computes streak & heatmap", () => {
    const zeroScore = calculateActivityScore({
      verifiedOrSemiToolsCount: 0,
      selfReportedToolsCount: 0,
      aiReposCount: 0,
      publishedMcpCount: 0,
      totalGithubStars: 0,
      mergedExternalPrCount: 0,
      hfModelsCount: 0,
      hfDatasetsCount: 0,
      hfSpacesCount: 0,
      hfTotalDownloads: 0,
      hfTotalLikes: 0,
      activeDays30d: 0,
      currentStreak: 0,
    });
    expect(zeroScore.totalScore).toBe(0);

    const activeBuilder = calculateActivityScore({
      verifiedOrSemiToolsCount: 4, // 20 pts
      selfReportedToolsCount: 3,   // +3 pts = 23/25
      aiReposCount: 3,             // 9 pts
      publishedMcpCount: 2,        // +8 -> capped at 15/15
      totalGithubStars: 999,       // floor(4 * log10(1000)) = 12 pts
      mergedExternalPrCount: 3,    // +6 = 18/20 -> githubScore = 33/35
      hfModelsCount: 2,
      hfDatasetsCount: 1,
      hfSpacesCount: 0,            // 3*3 = 9 pts + floor(2*log10(1000)) = 6 -> 15/15
      hfTotalDownloads: 900,
      hfTotalLikes: 99,
      activeDays30d: 20,           // 12 pts
      currentStreak: 10,           // 7 pts -> 19/25
    });

    expect(activeBuilder.toolsScore).toBe(23);
    expect(activeBuilder.githubScore).toBe(33);
    expect(activeBuilder.hfScore).toBe(15);
    expect(activeBuilder.consistencyScore).toBe(19);
    expect(activeBuilder.totalScore).toBe(90);

    // Extreme values never exceed 100
    const whaleScore = calculateActivityScore({
      verifiedOrSemiToolsCount: 50,
      selfReportedToolsCount: 50,
      aiReposCount: 100,
      publishedMcpCount: 50,
      totalGithubStars: 500_000,
      mergedExternalPrCount: 500,
      hfModelsCount: 100,
      hfDatasetsCount: 100,
      hfSpacesCount: 100,
      hfTotalDownloads: 10_000_000,
      hfTotalLikes: 50_000,
      activeDays30d: 30,
      currentStreak: 365,
    });
    expect(whaleScore.totalScore).toBe(100);

    // Streak & 30d calculation
    const streakRes = computeStreakAnd30d(
      {
        "2026-12-05": 3,
        "2026-12-04": 1,
        "2026-12-03": 2,
        "2026-12-01": 5,
      },
      "2026-12-05"
    );
    expect(streakRes.currentStreak).toBe(3);
    expect(streakRes.activeDays30d).toBe(4);

    const grid = buildHeatmapGrid(
      [
        {
          date: "2026-12-05",
          githubCount: 4,
          toolVerifyCount: 1,
          hfPublishCount: 0,
        },
      ],
      "2026-12-05"
    );
    expect(grid.totalGithub).toBe(4);
    expect(grid.totalCombined).toBe(5);
  });

  it("encrypts OAuth tokens with AES-256-GCM and classifies AI & MCP repos accurately", () => {
    const cipher = encryptSecret("gho_super_secret_oauth_token_123");
    expect(cipher).not.toContain("gho_super_secret");
    expect(decryptSecret(cipher)).toBe("gho_super_secret_oauth_token_123");

    const classified = classifyRepository(
      {
        name: "postgres-mcp-server",
        fullName: "alice/postgres-mcp-server",
        url: "https://github.com/alice/postgres-mcp-server",
        description: "A Model Context Protocol server for PostgreSQL",
        stars: 120,
        topics: ["mcp", "database"],
      },
      DEFAULT_AI_REPO_RULES
    );
    expect(classified.isAiRelated).toBe(true);
    expect(classified.isMcpServer).toBe(true);
  });
});
