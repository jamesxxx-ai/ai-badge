import { refreshSearchIndex } from "@/lib/search-index";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { recomputeUserActivityInDb } from "@/lib/verification-prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = z.discriminatedUnion("action", [
    z.object({ action: z.literal("self_light"), toolId: z.string().min(1).max(100) }).strict(),
    z.object({ action: z.literal("unlight"), toolId: z.string().min(1).max(100) }).strict(),
    z.object({ action: z.literal("toggle_public"), toolId: z.string().min(1).max(100), isPublic: z.boolean() }).strict(),
  ]).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid tool action" }, { status: 400 });
  const body = parsed.data;

  const tool = await prisma.aiTool.findUnique({ where: { id: body.toolId } });
  if (!tool) {
    return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  }

  if (body.action === "self_light") {
    const existing = await prisma.toolLightRecord.findUnique({
      where: { userId_toolId: { userId: user.id, toolId: tool.id } },
    });

    // Do not downgrade an already MCP-verified or Official-verified record
    if (!existing) {
      await prisma.toolLightRecord.create({
        data: {
          userId: user.id,
          toolId: tool.id,
          tier: "SELF_REPORTED",
          isPublic: true,
        },
      });
      await recomputeUserActivityInDb(user.id);
    }
    await refreshSearchIndex(user.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "unlight") {
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
      await tx.verificationCode.updateMany({ where: { userId: user.id, toolId: tool.id, usedAt: null }, data: { expiresAt: new Date() } });
      await tx.toolLightRecord.deleteMany({ where: { userId: user.id, toolId: tool.id } });
      await recomputeUserActivityInDb(user.id, tx);
    });
    await refreshSearchIndex(user.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_public") {
    await prisma.toolLightRecord.updateMany({
      where: { userId: user.id, toolId: tool.id },
      data: { isPublic: Boolean(body.isPublic) },
    });
    await refreshSearchIndex(user.id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
