import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { getAiRepoRules } from "@/lib/providers/github";

export async function GET() {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const [
    userCount,
    totalVerifications,
    pendingReviews,
    recentCodes,
    tools,
    aiRepoRules,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.toolLightRecord.count({
      where: { tier: { in: ["SEMI_VERIFIED", "FULL_VERIFIED"] } },
    }),
    prisma.toolLightRecord.findMany({
      where: { needsReview: true },
      include: {
        user: { select: { username: true, displayName: true } },
        tool: { select: { name: true, slug: true, expectedClientPatterns: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
    prisma.verificationCode.findMany({
      include: {
        user: { select: { username: true } },
        tool: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.aiTool.findMany({ orderBy: { sortOrder: "asc" } }),
    getAiRepoRules(),
  ]);

  return NextResponse.json({
    metrics: {
      userCount,
      totalVerifications,
      pendingReviewCount: pendingReviews.filter(
        (r) => r.reviewStatus === "PENDING"
      ).length,
    },
    pendingReviews,
    recentCodes,
    tools,
    aiRepoRules,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await req.json()) as {
    action:
      | "review_record"
      | "upsert_tool"
      | "toggle_tool"
      | "update_ai_rules";
    payload: Record<string, unknown>;
  };

  if (body.action === "review_record") {
    const id = String(body.payload.id || "");
    const status = body.payload.status === "APPROVED" ? "APPROVED" : "FLAGGED";
    const note = String(body.payload.note || "");
    await prisma.toolLightRecord.update({
      where: { id },
      data: {
        reviewStatus: status,
        needsReview: status === "FLAGGED",
        reviewNote: note || null,
        reviewedAt: new Date(),
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "upsert_tool") {
    const p = body.payload;
    const slug = String(p.slug || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "");
    const name = String(p.name || "").trim();
    if (!slug || !name) {
      return NextResponse.json({ error: "Tool name and slug are required" }, { status: 400 });
    }

    const expectedClientPatterns = Array.isArray(p.expectedClientPatterns)
      ? p.expectedClientPatterns.map(String)
      : String(p.expectedClientPatterns || slug)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const mcpSetupGuideJson =
      typeof p.mcpSetupGuideJson === "object" && p.mcpSetupGuideJson !== null
        ? p.mcpSetupGuideJson
        : {
            transport: "streamable-http",
            configSnippet: `{\n  "mcpServers": {\n    "ai-badge": {\n      "url": "{{MCP_URL}}"\n    }\n  }\n}`,
            steps: [
              "Add the remote URL {{MCP_URL}} to your tool's MCP configuration",
              "Send the verification instruction in your tool to call verify(code)",
            ],
          };

    const tool = await prisma.aiTool.upsert({
      where: { slug },
      create: {
        slug,
        name,
        vendor: String(p.vendor || ""),
        category: String(p.category || "AI Tool"),
        iconKey: String(p.iconKey || slug),
        officialUrl: String(p.officialUrl || "https://example.com"),
        description: String(p.description || ""),
        supportsMcp: p.supportsMcp !== false,
        expectedClientPatterns,
        mcpSetupGuideJson: mcpSetupGuideJson as object,
        testedStatus: String(p.testedStatus || "CONFIGURED"),
        testedNote: p.testedNote ? String(p.testedNote) : null,
        sortOrder: Number(p.sortOrder ?? 99),
        isActive: p.isActive !== false,
      },
      update: {
        name,
        vendor: String(p.vendor || ""),
        category: String(p.category || "AI Tool"),
        iconKey: String(p.iconKey || slug),
        officialUrl: String(p.officialUrl || "https://example.com"),
        description: String(p.description || ""),
        supportsMcp: p.supportsMcp !== false,
        expectedClientPatterns,
        mcpSetupGuideJson: mcpSetupGuideJson as object,
        testedStatus: String(p.testedStatus || "CONFIGURED"),
        testedNote: p.testedNote ? String(p.testedNote) : null,
        sortOrder: Number(p.sortOrder ?? 99),
        isActive: p.isActive !== false,
      },
    });
    return NextResponse.json({ ok: true, tool });
  }

  if (body.action === "toggle_tool") {
    const id = String(body.payload.id || "");
    const isActive = Boolean(body.payload.isActive);
    await prisma.aiTool.update({
      where: { id },
      data: { isActive },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "update_ai_rules") {
    await prisma.systemConfig.upsert({
      where: { key: "ai_repo_rules" },
      create: {
        key: "ai_repo_rules",
        valueJson: body.payload as object,
        description: "AI repository and published MCP server detection rules",
      },
      update: {
        valueJson: body.payload as object,
      },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
}
