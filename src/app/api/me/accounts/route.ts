import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { syncGithubForUser } from "@/lib/providers/github";
import { syncHuggingFaceForUser } from "@/lib/providers/huggingface";
import { refreshAllUserPlatforms } from "@/lib/providers/oauth";
import { recomputeUserActivityInDb } from "@/lib/verification-prisma";
import type { AccountProvider } from "@prisma/client";

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    provider: AccountProvider;
    isPublic: boolean;
  };

  await prisma.connectedAccount.updateMany({
    where: { userId: user.id, provider: body.provider },
    data: { isPublic: Boolean(body.isPublic) },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const provider = req.nextUrl.searchParams.get("provider") as AccountProvider | null;
  if (!provider) {
    return NextResponse.json({ error: "Missing provider" }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.connectedAccount.deleteMany({
      where: { userId: user.id, provider },
    });
    if (provider === "GITHUB") {
      await tx.githubSnapshot.deleteMany({ where: { userId: user.id } });
    }
    if (provider === "HUGGINGFACE") {
      await tx.huggingFaceSnapshot.deleteMany({ where: { userId: user.id } });
    }
  });

  await recomputeUserActivityInDb(user.id);
  return NextResponse.json({ ok: true });
}

/**
 * Manual refresh or local-dev public handle sync for GitHub / Hugging Face.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "refresh_all" | "sync_github_public" | "sync_hf_public";
    username?: string;
  };

  try {
    if (body.action === "sync_github_public") {
      if (process.env.ENABLE_DEV_AUTH !== "true" && process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "生产环境请通过 GitHub OAuth 连接" },
          { status: 403 }
        );
      }
      const handle = (body.username || "").trim();
      if (!handle) {
        return NextResponse.json({ error: "请输入 GitHub 用户名" }, { status: 400 });
      }
      await prisma.connectedAccount.upsert({
        where: { userId_provider: { userId: user.id, provider: "GITHUB" } },
        create: {
          userId: user.id,
          provider: "GITHUB",
          providerAccountId: `gh-public-${handle.toLowerCase()}`,
          username: handle,
          displayName: handle,
          profileUrl: `https://github.com/${handle}`,
          isPublic: true,
        },
        update: {
          username: handle,
          profileUrl: `https://github.com/${handle}`,
        },
      });
      const snap = await syncGithubForUser({
        userId: user.id,
        githubUsername: handle,
        force: true,
      });
      return NextResponse.json({ ok: true, snapshot: snap });
    }

    if (body.action === "sync_hf_public") {
      if (process.env.ENABLE_DEV_AUTH !== "true" && process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "生产环境请通过 Hugging Face OAuth 连接" },
          { status: 403 }
        );
      }
      const handle = (body.username || "").trim();
      if (!handle) {
        return NextResponse.json({ error: "请输入 Hugging Face 用户名" }, { status: 400 });
      }
      await prisma.connectedAccount.upsert({
        where: { userId_provider: { userId: user.id, provider: "HUGGINGFACE" } },
        create: {
          userId: user.id,
          provider: "HUGGINGFACE",
          providerAccountId: `hf-public-${handle.toLowerCase()}`,
          username: handle,
          displayName: handle,
          profileUrl: `https://huggingface.co/${handle}`,
          isPublic: true,
        },
        update: {
          username: handle,
          profileUrl: `https://huggingface.co/${handle}`,
        },
      });
      const snap = await syncHuggingFaceForUser({
        userId: user.id,
        hfUsername: handle,
        force: true,
      });
      return NextResponse.json({ ok: true, snapshot: snap });
    }

    const results = await refreshAllUserPlatforms(user.id, true);
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "同步失败，已保留上次数据" },
      { status: 502 }
    );
  }
}
