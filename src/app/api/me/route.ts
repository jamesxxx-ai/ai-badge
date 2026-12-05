import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  destroyCurrentSession,
  ensureUserDefaults,
  getCurrentUser,
  isAdminUser,
} from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { isProviderConfigured } from "@/lib/providers/oauth";
import type { WorkStatus } from "@prisma/client";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureUserDefaults(user.id);
  const fullData = await loadPublicProfileByUsername(user.username, {
    includeHiddenForOwner: true,
  });

  const connectedAccounts = await prisma.connectedAccount.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      provider: true,
      username: true,
      displayName: true,
      profileUrl: true,
      isPublic: true,
      scopes: true,
      metricsJson: true,
      lastSyncedAt: true,
      lastSyncStatus: true,
      lastSyncError: true,
    },
  });

  return NextResponse.json({
    isAdmin: isAdminUser(user),
    enableDevAuth: process.env.ENABLE_DEV_AUTH === "true",
    oauthConfigured: {
      x: isProviderConfigured("x"),
      youtube: isProviderConfigured("youtube"),
      linkedin: isProviderConfigured("linkedin"),
      github: isProviderConfigured("github"),
      huggingface: isProviderConfigured("huggingface"),
    },
    connectedAccounts,
    profile: fullData,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    displayName?: string;
    avatarUrl?: string;
    selfProfile?: {
      bio?: string;
      city?: string;
      specialties?: string[];
      currentStatus?: WorkStatus;
      linkedinProfileUrl?: string;
      productLinks?: Array<{ name: string; url: string; description?: string }>;
      hackathonAwards?: Array<{
        event: string;
        award: string;
        project?: string;
        year?: string;
        url?: string;
      }>;
    };
    visibility?: Record<string, boolean>;
  };

  if (body.displayName !== undefined || body.avatarUrl !== undefined) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(body.displayName !== undefined
          ? { displayName: body.displayName.trim().slice(0, 60) || user.username }
          : {}),
        ...(body.avatarUrl !== undefined
          ? { avatarUrl: body.avatarUrl.trim() || null }
          : {}),
      },
    });
  }

  if (body.selfProfile) {
    const sp = body.selfProfile;
    await prisma.selfProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        bio: sp.bio?.slice(0, 500) ?? null,
        city: sp.city?.slice(0, 80) ?? null,
        specialties: (sp.specialties ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
        currentStatus: sp.currentStatus ?? "HIDDEN",
        linkedinProfileUrl: sp.linkedinProfileUrl?.trim() || null,
        productLinksJson: (sp.productLinks ?? []).slice(0, 10),
        hackathonAwardsJson: (sp.hackathonAwards ?? []).slice(0, 10),
      },
      update: {
        ...(sp.bio !== undefined ? { bio: sp.bio.slice(0, 500) } : {}),
        ...(sp.city !== undefined ? { city: sp.city.slice(0, 80) } : {}),
        ...(sp.specialties !== undefined
          ? {
              specialties: sp.specialties
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 15),
            }
          : {}),
        ...(sp.currentStatus !== undefined
          ? { currentStatus: sp.currentStatus }
          : {}),
        ...(sp.linkedinProfileUrl !== undefined
          ? { linkedinProfileUrl: sp.linkedinProfileUrl.trim() || null }
          : {}),
        ...(sp.productLinks !== undefined
          ? { productLinksJson: sp.productLinks.slice(0, 10) }
          : {}),
        ...(sp.hackathonAwards !== undefined
          ? { hackathonAwardsJson: sp.hackathonAwards.slice(0, 10) }
          : {}),
      },
    });
  }

  if (body.visibility) {
    const allowedKeys = [
      "showToolsWall",
      "showSelfReportedTools",
      "showGithub",
      "showHuggingFace",
      "showMcpServices",
      "showHeatmap",
      "showActivityScore",
      "showBio",
      "showCity",
      "showSpecialties",
      "showProducts",
      "showAwards",
      "showSocials",
      "showCurrentStatus",
      "allowAgentRead",
      "showOnLeaderboard",
    ] as const;

    const cleanVis: Record<string, boolean> = {};
    for (const k of allowedKeys) {
      if (typeof body.visibility[k] === "boolean") {
        cleanVis[k] = body.visibility[k]!;
      }
    }

    await prisma.visibilitySetting.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...cleanVis },
      update: cleanVis,
    });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Permanently deletes the user's account and ALL associated data, encrypted tokens, snapshots, and logs.
 */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await destroyCurrentSession();
  await prisma.user.delete({ where: { id: user.id } });

  return NextResponse.json({
    ok: true,
    message: "账号及全部关联数据、加密令牌已彻底删除",
  });
}
