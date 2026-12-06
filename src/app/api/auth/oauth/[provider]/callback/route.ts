import { refreshSearchIndex } from "@/lib/search-index";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { resolveLoginIdentity } from "@/lib/login-identity";
import {
  createUserSession,
  getCurrentUser,
} from "@/lib/auth";
import {
  exchangeOAuthCodeAndFetchProfile,
  getAppBaseUrl,
  type OAuthProviderSlug,
  parseOAuthState,
  saveConnectedAccountEncrypted,
} from "@/lib/providers/oauth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider.toLowerCase() as OAuthProviderSlug;
  const baseUrl = getAppBaseUrl();
  if (!["x", "github", "youtube", "linkedin", "huggingface"].includes(provider)) {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
  }

  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");

  if (oauthError || !code || !stateParam) {
    return NextResponse.redirect(
      `${baseUrl}/?oauth_error=${encodeURIComponent(
        oauthError || "missing_code"
      )}`
    );
  }

  const cookieStore = await cookies();
  const expectedCookie = cookieStore.get(`oauth_state_${provider}`)?.value;
  cookieStore.delete(`oauth_state_${provider}`);

  const parsedState = expectedCookie ? parseOAuthState(stateParam, expectedCookie) : null;
  if (!parsedState || parsedState.provider !== provider) {
    return NextResponse.redirect(`${baseUrl}/?oauth_error=state_expired`);
  }
  let user = await getCurrentUser();
  if ((parsedState.userId || null) !== (user?.id || null)) {
    return NextResponse.redirect(`${baseUrl}/?oauth_error=session_changed`);
  }

  try {
    const profile = await exchangeOAuthCodeAndFetchProfile({
      provider,
      code,
      codeVerifier: parsedState.codeVerifier,
    });

    const signingIn = !user && (provider === "x" || provider === "github");
    if (signingIn) {
      user = await resolveLoginIdentity({ ...profile, providerEnum: provider === "x" ? "X" : "GITHUB" });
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

    await refreshSearchIndex(user.id);
    if (signingIn) await createUserSession(user.id, req.headers.get("user-agent"));

    // The user can refresh public contribution statistics from the dashboard.
    // Keep sign-in limited to identity so slow upstream statistics cannot block MCP onboarding.
    return NextResponse.redirect(`${baseUrl}/verify?connected=${provider}`);
  } catch {
    const msg = "authorization_failed";
    return NextResponse.redirect(
      `${baseUrl}/?oauth_error=${encodeURIComponent(msg.slice(0, 120))}`
    );
  }
}
