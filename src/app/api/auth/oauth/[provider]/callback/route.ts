import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  createUserSession,
  ensureUserDefaults,
  getCurrentUser,
} from "@/lib/auth";
import {
  exchangeOAuthCodeAndFetchProfile,
  getAppBaseUrl,
  type OAuthProviderSlug,
  parseOAuthState,
  saveConnectedAccountEncrypted,
} from "@/lib/providers/oauth";
import { syncGithubForUser } from "@/lib/providers/github";
import { syncHuggingFaceForUser } from "@/lib/providers/huggingface";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider.toLowerCase() as OAuthProviderSlug;
  const baseUrl = getAppBaseUrl();

  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");

  if (oauthError || !code || !stateParam) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?oauth_error=${encodeURIComponent(
        oauthError || "missing_code"
      )}`
    );
  }

  const cookieStore = await cookies();
  const expectedCookie = cookieStore.get(`oauth_state_${provider}`)?.value;
  cookieStore.delete(`oauth_state_${provider}`);

  if (!expectedCookie || expectedCookie !== stateParam) {
    return NextResponse.redirect(`${baseUrl}/dashboard?oauth_error=state_mismatch`);
  }

  const parsedState = parseOAuthState(stateParam);
  if (!parsedState || parsedState.provider !== provider) {
    return NextResponse.redirect(`${baseUrl}/dashboard?oauth_error=state_expired`);
  }

  try {
    const profile = await exchangeOAuthCodeAndFetchProfile({
      provider,
      code,
      codeVerifier: parsedState.codeVerifier,
    });

    let user = await getCurrentUser();

    // X is the primary login account: find or create User if not currently logged in
    if (provider === "x" && !user) {
      const existingBinding = await prisma.connectedAccount.findUnique({
        where: {
          provider_providerAccountId: {
            provider: "X",
            providerAccountId: profile.providerAccountId,
          },
        },
        include: { user: true },
      });

      if (existingBinding) {
        user = existingBinding.user;
      } else {
        const baseHandle = (profile.username || "ai_user")
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "")
          .slice(0, 24) || "ai_user";
        const conflict = await prisma.user.findUnique({
          where: { username: baseHandle },
        });
        const finalUsername = conflict
          ? `${baseHandle}_${Math.floor(100 + Math.random() * 900)}`
          : baseHandle;

        user = await prisma.user.create({
          data: {
            username: finalUsername,
            displayName: profile.displayName || finalUsername,
            avatarUrl: profile.avatarUrl,
          },
        });
        await ensureUserDefaults(user.id);
      }

      await createUserSession(user.id, req.headers.get("user-agent"));
    }

    if (!user) {
      return NextResponse.redirect(`${baseUrl}/?error=login_required`);
    }

    await saveConnectedAccountEncrypted({
      userId: user.id,
      providerEnum: profile.providerEnum,
      providerAccountId: profile.providerAccountId,
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      profileUrl: profile.profileUrl,
      accessToken: profile.accessToken,
      refreshToken: profile.refreshToken,
      expiresIn: profile.expiresIn,
      scopes: profile.scopes,
      metrics: profile.metrics,
    });

    if (provider === "github" && profile.username) {
      await syncGithubForUser({
        userId: user.id,
        githubUsername: profile.username,
        force: true,
      }).catch(() => {});
    } else if (provider === "huggingface" && profile.username) {
      await syncHuggingFaceForUser({
        userId: user.id,
        hfUsername: profile.username,
        force: true,
      }).catch(() => {});
    }

    return NextResponse.redirect(`${baseUrl}/dashboard?connected=${provider}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "oauth_exchange_failed";
    return NextResponse.redirect(
      `${baseUrl}/dashboard?oauth_error=${encodeURIComponent(msg.slice(0, 120))}`
    );
  }
}
