import { refreshSearchIndex } from "@/lib/search-index";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { syncGithubForUser } from "@/lib/providers/github";
import { syncHuggingFaceForUser } from "@/lib/providers/huggingface";
import { refreshAllUserPlatforms } from "@/lib/providers/oauth";
import { recomputeUserActivityInDb } from "@/lib/verification-prisma";
import { z } from "zod";
const providerSchema = z.enum(["X", "GITHUB", "HUGGINGFACE", "YOUTUBE", "LINKEDIN"]);

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = z.object({ provider: providerSchema, isPublic: z.boolean() }).strict().safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid account settings" }, { status: 400 });
  const body = parsed.data;

  await prisma.connectedAccount.updateMany({
    where: { userId: user.id, provider: body.provider },
    data: { isPublic: Boolean(body.isPublic) },
  });

  await refreshSearchIndex(user.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = providerSchema.safeParse(req.nextUrl.searchParams.get("provider"));
  if (!parsed.success) return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  const provider = parsed.data;
  const removed = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
    if (["X", "GITHUB"].includes(provider)) {
      const alternatives = await tx.connectedAccount.count({ where: { userId: user.id, provider: { in: ["X", "GITHUB"], not: provider }, encryptedAccessToken: { not: null } } });
      if (alternatives === 0) return false;
    }
    await tx.connectedAccount.deleteMany({
      where: { userId: user.id, provider },
    });
    if (provider === "GITHUB") {
      await tx.githubSnapshot.deleteMany({ where: { userId: user.id } });
    }
    if (provider === "HUGGINGFACE") {
      await tx.huggingFaceSnapshot.deleteMany({ where: { userId: user.id } });
    }
    await recomputeUserActivityInDb(user.id, tx);
    return true;
  });
  if (!removed) return NextResponse.json({ error: "Connect another sign-in account before disconnecting this one." }, { status: 409 });

  await refreshSearchIndex(user.id);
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
      if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEV_AUTH !== "true") {
        return NextResponse.json(
          { error: "Use GitHub OAuth to connect in production" },
          { status: 403 }
        );
      }
      const handle = (body.username || "").trim();
      if (!handle) {
        return NextResponse.json({ error: "Enter a GitHub username" }, { status: 400 });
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
          verificationMethod: "DEV_PUBLIC_HANDLE",
        },
        update: {
          verificationMethod: "DEV_PUBLIC_HANDLE", verifiedAt: null, metricsVerifiedAt: null,
          encryptedAccessToken: null, encryptedRefreshToken: null, tokenExpiresAt: null,
          refreshLeaseId: null, refreshLeaseUntil: null,
          username: handle,
          profileUrl: `https://github.com/${handle}`,
        },
      });
      const snap = await syncGithubForUser({
        userId: user.id,
        githubUsername: handle,
        force: true,
      });
      await refreshSearchIndex(user.id);
      return NextResponse.json({ ok: true, snapshot: snap });
    }

    if (body.action === "sync_hf_public") {
      if (process.env.NODE_ENV === "production" || process.env.ENABLE_DEV_AUTH !== "true") {
        return NextResponse.json(
          { error: "Use Hugging Face OAuth to connect in production" },
          { status: 403 }
        );
      }
      const handle = (body.username || "").trim();
      if (!handle) {
        return NextResponse.json({ error: "Enter a Hugging Face username" }, { status: 400 });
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
          verificationMethod: "DEV_PUBLIC_HANDLE",
        },
        update: {
          verificationMethod: "DEV_PUBLIC_HANDLE", verifiedAt: null, metricsVerifiedAt: null,
          encryptedAccessToken: null, encryptedRefreshToken: null, tokenExpiresAt: null,
          refreshLeaseId: null, refreshLeaseUntil: null,
          username: handle,
          profileUrl: `https://huggingface.co/${handle}`,
        },
      });
      const snap = await syncHuggingFaceForUser({
        userId: user.id,
        hfUsername: handle,
        force: true,
      });
      await refreshSearchIndex(user.id);
      return NextResponse.json({ ok: true, snapshot: snap });
    }

    const results = await refreshAllUserPlatforms(user.id, true);
    await refreshSearchIndex(user.id);
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed. The previous snapshot was retained." },
      { status: 502 }
    );
  }
}
