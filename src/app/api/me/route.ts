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
import { profilePatchSchema, deleteAccountSchema } from "@/lib/profile-input";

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
    enableDevAuth: process.env.NODE_ENV !== "production" && process.env.ENABLE_DEV_AUTH === "true",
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

  const parsed = profilePatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "资料格式不正确" }, { status: 400 });
  }
  const body = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {

      if (body.displayName !== undefined || body.avatarUrl !== undefined) {
        await tx.user.update({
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
        await tx.selfProfile.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            bio: sp.bio?.slice(0, 500) ?? null,
            city: sp.city?.slice(0, 80) ?? null,
            specialties: (sp.specialties ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 15),
            currentStatus: sp.currentStatus ?? "HIDDEN",
            linkedinProfileUrl: sp.linkedinProfileUrl?.trim() || null,
            productLinksJson: (sp.productLinks ?? []).slice(0, 10),
            creationsJson: sp.creations ?? [],
            hackathonAwardsJson: (sp.hackathonAwards ?? []).slice(0, 10),
          },
          update: {
            ...(sp.creations !== undefined ? { creationsJson: sp.creations } : {}),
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
          "showCreations",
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

        await tx.visibilitySetting.upsert({
          where: { userId: user.id },
          create: { userId: user.id, allowAgentRead: false, showOnLeaderboard: false, ...cleanVis },
          update: cleanVis,
        });
      }
    });
  } catch {
    return NextResponse.json({ error: "保存失败，内容未更新，请稍后重试。" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Permanently deletes the user's account and ALL associated data, encrypted tokens, snapshots, and logs.
 */
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!deleteAccountSchema.safeParse(await req.json().catch(() => null)).success) {
    return NextResponse.json({ error: "请输入 DELETE 确认删除。" }, { status: 400 });
  }

  await destroyCurrentSession();
  await prisma.user.delete({ where: { id: user.id } });

  return NextResponse.json({
    ok: true,
    message: "账号及全部关联数据、加密令牌已彻底删除",
  });
}
