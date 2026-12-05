import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  issueToolVerificationCode,
  normalizeCodeInput,
  VerificationError,
} from "@/lib/verification";
import { prismaVerificationStore } from "@/lib/verification-prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as { toolId?: string };
  if (!body.toolId) {
    return NextResponse.json({ error: "Missing toolId" }, { status: 400 });
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const dynamicOrigin = forwardedHost
    ? `${forwardedProto || "https"}://${forwardedHost}`
    : req.nextUrl.origin;

  try {
    const issued = await issueToolVerificationCode(prismaVerificationStore, {
      userId: user.id,
      toolIdOrSlug: body.toolId,
      appUrl: dynamicOrigin,
    });
    return NextResponse.json(issued);
  } catch (err) {
    if (err instanceof VerificationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return NextResponse.json(
      { error: "生成验证码失败，请稍后重试" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawCode = req.nextUrl.searchParams.get("code") || "";
  const code = normalizeCodeInput(rawCode);
  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }

  const record = await prisma.verificationCode.findUnique({
    where: { code },
    include: { tool: true },
  });

  if (!record || record.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    code: record.code,
    toolName: record.tool.name,
    verified: record.usedAt !== null,
    expired: record.usedAt === null && record.expiresAt.getTime() <= Date.now(),
    usedAt: record.usedAt?.toISOString() ?? null,
    clientName: record.clientName,
    clientVersion: record.clientVersion,
    needsReview: record.needsReview,
  });
}
