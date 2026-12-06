import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import {
  buildOAuthAuthorizeUrl,
  getAppBaseUrl,
  isProviderConfigured,
  type OAuthProviderSlug,
} from "@/lib/providers/oauth";

const VALID_PROVIDERS: OAuthProviderSlug[] = [
  "x",
  "youtube",
  "linkedin",
  "github",
  "huggingface",
];

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider.toLowerCase() as OAuthProviderSlug;

  if (!VALID_PROVIDERS.includes(provider)) {
    return NextResponse.json({ error: "Unsupported OAuth provider" }, { status: 400 });
  }

  const currentUser = await getCurrentUser();
  if (!["x", "github"].includes(provider) && !currentUser) {
    return NextResponse.redirect(`${getAppBaseUrl()}/?error=login_required`);
  }

  if (!isProviderConfigured(provider)) {
    const dest = currentUser ? "/dashboard" : "/";
    return NextResponse.redirect(
      `${getAppBaseUrl()}${dest}?oauth_missing=${provider}`
    );
  }

  const { authorizeUrl, privateState } = buildOAuthAuthorizeUrl({
    provider,
    userId: currentUser?.id,
  });

  const isHttps = getAppBaseUrl().startsWith("https://");
  const cookieStore = await cookies();
  cookieStore.set(`oauth_state_${provider}`, privateState, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || isHttps,
    path: "/",
    maxAge: 900,
  });

  return NextResponse.redirect(authorizeUrl);
}
