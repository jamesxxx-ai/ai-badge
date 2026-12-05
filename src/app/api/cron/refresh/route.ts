import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { refreshAllUserPlatforms } from "@/lib/providers/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const expectedSecret = process.env.CRON_SECRET;

  if (
    process.env.NODE_ENV === "production" &&
    expectedSecret &&
    authHeader !== `Bearer ${expectedSecret}`
  ) {
    return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
  }

  const users = await prisma.user.findMany({
    select: { id: true, username: true },
    take: 200,
  });

  const summary: Record<string, unknown> = {};
  for (const u of users) {
    summary[u.username] = await refreshAllUserPlatforms(u.id, false);
  }

  return NextResponse.json({
    ok: true,
    refreshedUsers: users.length,
    ranAt: new Date().toISOString(),
    summary,
  });
}
