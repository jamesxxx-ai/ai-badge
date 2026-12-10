import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  issueToolVerificationCode,
  VerificationError,
} from "@/lib/verification";
import { prismaVerificationStore } from "@/lib/verification-prisma";

export async function POST(req: NextRequest) {
  const origin = new URL(process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).origin;
  if (req.headers.get("origin") !== origin) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = z.object({ toolId: z.string().min(1).max(100) }).strict().safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a tool to verify" }, { status: 400 });

  try {
    const issued = await issueToolVerificationCode(prismaVerificationStore, {
      userId: user.id,
      toolIdOrSlug: parsed.data.toolId,
      appUrl: origin,
    });
    return NextResponse.json(issued, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof VerificationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not generate a code. Please try again later." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id || id.length > 100) return NextResponse.json({ error: "Missing verification id" }, { status: 400 });
  const record = await prisma.verificationCode.findUnique({ where: { id }, include: { tool: true } });

  if (!record || record.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: record.id,
    expiresAt: record.expiresAt.toISOString(),
    status: record.usedAt ? "verified" : record.expiresAt.getTime() <= Date.now() ? "expired" : record.needsReview ? "client_mismatch" : "pending",
    toolName: record.tool.name,
    verified: record.usedAt !== null,
    expired: record.usedAt === null && record.expiresAt.getTime() <= Date.now(),
    usedAt: record.usedAt?.toISOString() ?? null,
    clientName: record.clientName,
    clientVersion: record.clientVersion,
    needsReview: record.needsReview,
  }, { headers: { "Cache-Control": "no-store" } });
}
