import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createUserSession, ensureUserDefaults } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEV_AUTH !== "true") {
    return NextResponse.json(
      { error: "本地开发快捷登录在生产环境中已禁用，请使用 X OAuth 2.0 登录" },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    username?: string;
    displayName?: string;
  };

  const cleanUsername = (body.username || "alexchen")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 30);

  if (!cleanUsername) {
    return NextResponse.json({ error: "请输入有效的用户名" }, { status: 400 });
  }

  let user = await prisma.user.findUnique({
    where: { username: cleanUsername },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        username: cleanUsername,
        displayName: body.displayName?.trim() || cleanUsername,
        avatarUrl: `https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(
          cleanUsername
        )}`,
      },
    });
    await ensureUserDefaults(user.id);
  }

  await createUserSession(user.id, req.headers.get("user-agent"));

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
    },
  });
}
