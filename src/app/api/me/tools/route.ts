import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { recomputeUserActivityInDb } from "@/lib/verification-prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    action: "self_light" | "unlight" | "toggle_public";
    toolId: string;
    isPublic?: boolean;
  };

  const tool = await prisma.aiTool.findUnique({ where: { id: body.toolId } });
  if (!tool) {
    return NextResponse.json({ error: "未找到该工具" }, { status: 404 });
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
    return NextResponse.json({ ok: true });
  }

  if (body.action === "unlight") {
    await prisma.toolLightRecord.deleteMany({
      where: { userId: user.id, toolId: tool.id },
    });
    await recomputeUserActivityInDb(user.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_public") {
    await prisma.toolLightRecord.updateMany({
      where: { userId: user.id, toolId: tool.id },
      data: { isPublic: Boolean(body.isPublic) },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
