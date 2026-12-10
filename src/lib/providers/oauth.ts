import { OAuthRefreshError, refreshProviderToken } from "./oauth-refresh";
import { prisma } from "../db";
import { decryptSecret, encryptSecret, generatePkcePair, signPayload, verifySignedPayload } from "../crypto";
import { fetchExternalJson } from "../http-client";
import { syncGithubForUser } from "./github";
import { syncHuggingFaceForUser } from "./huggingface";
import type { AccountProvider } from "@prisma/client";
import { randomBytes } from "crypto";

export type OAuthProviderSlug = "x" | "youtube" | "linkedin" | "github" | "huggingface";

export interface OAuthStatePayload {
  provider: OAuthProviderSlug;
  nonce: string;
  codeVerifier?: string;
  userId?: string;
  iat: number;
}

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function isProviderConfigured(provider: OAuthProviderSlug): boolean {
  switch (provider) {
    case "x":
      return Boolean(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET);
    case "youtube":
      return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
    case "linkedin":
      return Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
    case "github":
      return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
    case "huggingface":
      return Boolean(process.env.HF_CLIENT_ID && process.env.HF_CLIENT_SECRET);
  }
}

export function buildOAuthAuthorizeUrl(params: {
  provider: OAuthProviderSlug;
  userId?: string;
}): { authorizeUrl: string; signedState: string; privateState: string } {
  const redirectUri = `${getAppBaseUrl()}/api/auth/oauth/${params.provider}/callback`;
  const pkce = generatePkcePair();
  const statePayload: OAuthStatePayload = {
    provider: params.provider,
    nonce: randomBytes(32).toString("base64url"),
    codeVerifier: pkce.codeVerifier,
    userId: params.userId,
    iat: Date.now(),
  };
  const signedState = signPayload({ provider: statePayload.provider, nonce: statePayload.nonce, iat: statePayload.iat });
  const privateState = encryptSecret(JSON.stringify({ ...statePayload, signedState }));

  switch (params.provider) {
    case "x": {
      const u = new URL("https://twitter.com/i/oauth2/authorize");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", process.env.X_CLIENT_ID || "");
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "tweet.read users.read offline.access");
      u.searchParams.set("state", signedState);
      u.searchParams.set("code_challenge", pkce.codeChallenge);
      u.searchParams.set("code_challenge_method", "S256");
      return { authorizeUrl: u.toString(), signedState, privateState };
    }
    case "youtube": {
      const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID || "");
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set(
        "scope",
        "openid profile https://www.googleapis.com/auth/youtube.readonly"
      );
      u.searchParams.set("access_type", "offline");
      u.searchParams.set("prompt", "consent");
      u.searchParams.set("state", signedState);
      return { authorizeUrl: u.toString(), signedState, privateState };
    }
    case "linkedin": {
      // Official "Sign In with LinkedIn using OpenID Connect" — minimal scope, zero scraping
      const u = new URL("https://www.linkedin.com/oauth/v2/authorization");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", process.env.LINKEDIN_CLIENT_ID || "");
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "openid profile email");
      u.searchParams.set("state", signedState);
      return { authorizeUrl: u.toString(), signedState, privateState };
    }
    case "github": {
      // Empty scope requests public read-only access; no private repositories or email.
      const u = new URL("https://github.com/login/oauth/authorize");
      u.searchParams.set("client_id", process.env.GITHUB_CLIENT_ID || "");
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "");
      u.searchParams.set("code_challenge", pkce.codeChallenge);
      u.searchParams.set("code_challenge_method", "S256");
      u.searchParams.set("state", signedState);
      return { authorizeUrl: u.toString(), signedState, privateState };
    }
    case "huggingface": {
      const u = new URL("https://huggingface.co/oauth/authorize");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", process.env.HF_CLIENT_ID || "");
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "openid profile");
      u.searchParams.set("state", signedState);
      u.searchParams.set("code_challenge", pkce.codeChallenge);
      u.searchParams.set("code_challenge_method", "S256");
      return { authorizeUrl: u.toString(), signedState, privateState };
    }
  }
}

export function parseOAuthState(stateToken: string, encryptedCookie: string): OAuthStatePayload | null {
  let privateState: OAuthStatePayload & { signedState: string };
  try { privateState = JSON.parse(decryptSecret(encryptedCookie)); } catch { return null; }
  if (privateState.signedState !== stateToken) return null;
  const parsed = verifySignedPayload<OAuthStatePayload>(stateToken);
  if (!parsed) return null;
  if (!Number.isFinite(parsed.iat) || parsed.iat > Date.now() + 30_000 || Date.now() - parsed.iat > 15 * 60 * 1000) return null;
  if (privateState.provider !== parsed.provider || privateState.nonce !== parsed.nonce) return null;
  return privateState;
}

export async function exchangeOAuthCodeAndFetchProfile(params: {
  provider: OAuthProviderSlug;
  code: string;
  codeVerifier?: string;
}) {
  const redirectUri = `${getAppBaseUrl()}/api/auth/oauth/${params.provider}/callback`;

  switch (params.provider) {
    case "x": {
      const basicAuth = Buffer.from(
        `${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`
      ).toString("base64");
      const tokenResp = await fetchExternalJson<{
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      }>("https://api.x.com/2/oauth2/token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          code: params.code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
          code_verifier: params.codeVerifier || "",
        }).toString(),
      });

      const userResp = await fetchExternalJson<{
        data: {
          id: string;
          username: string;
          name: string;
          profile_image_url?: string;
          description?: string;
          public_metrics?: {
            followers_count: number;
            following_count: number;
            tweet_count: number;
          };
        };
      }>(
        "https://api.x.com/2/users/me?user.fields=profile_image_url,public_metrics,description",
        {
          headers: { Authorization: `Bearer ${tokenResp.access_token}` },
        }
      );

      const u = userResp.data;
      return {
        providerEnum: "X" as AccountProvider,
        providerAccountId: u.id,
        username: u.username,
        displayName: u.name,
        avatarUrl: u.profile_image_url ?? null,
        profileUrl: `https://x.com/${u.username}`,
        accessToken: tokenResp.access_token,
        refreshToken: tokenResp.refresh_token ?? null,
        expiresIn: tokenResp.expires_in ?? null,
        scopes: tokenResp.scope ?? "tweet.read users.read offline.access",
        metrics: u.public_metrics ? {
          followersCount: u.public_metrics.followers_count,
          followingCount: u.public_metrics.following_count,
          postsCount: u.public_metrics.tweet_count,
        } : {},
      };
    }

    case "youtube": {
      const tokenResp = await fetchExternalJson<{
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
      }>("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: params.code,
          client_id: process.env.GOOGLE_CLIENT_ID || "",
          client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }).toString(),
      });

      const ytResp = await fetchExternalJson<{
        items?: Array<{
          id: string;
          snippet: {
            title: string;
            customUrl?: string;
            thumbnails?: { default?: { url?: string } };
          };
          statistics: {
            subscriberCount?: string;
            videoCount?: string;
            viewCount?: string;
          };
        }>;
      }>(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
        {
          headers: { Authorization: `Bearer ${tokenResp.access_token}` },
        }
      );

      const ch = ytResp.items?.[0];
      if (!ch) {
        throw new Error("No YouTube channel was found for this Google account");
      }

      const handle = ch.snippet.customUrl || ch.id;
      return {
        providerEnum: "YOUTUBE" as AccountProvider,
        providerAccountId: ch.id,
        username: handle,
        displayName: ch.snippet.title,
        avatarUrl: ch.snippet.thumbnails?.default?.url ?? null,
        profileUrl: ch.snippet.customUrl
          ? `https://www.youtube.com/${ch.snippet.customUrl}`
          : `https://www.youtube.com/channel/${ch.id}`,
        accessToken: tokenResp.access_token,
        refreshToken: tokenResp.refresh_token ?? null,
        expiresIn: tokenResp.expires_in ?? null,
        scopes: tokenResp.scope ?? "youtube.readonly",
        metrics: {
          subscriberCount: ch.statistics.subscriberCount === undefined ? null : Number(ch.statistics.subscriberCount),
          videoCount: ch.statistics.videoCount === undefined ? null : Number(ch.statistics.videoCount),
          viewCount: ch.statistics.viewCount === undefined ? null : Number(ch.statistics.viewCount),
        },
      };
    }

    case "linkedin": {
      const tokenResp = await fetchExternalJson<{
        access_token: string;
        expires_in?: number;
        scope?: string;
      }>("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: params.code,
          redirect_uri: redirectUri,
          client_id: process.env.LINKEDIN_CLIENT_ID || "",
          client_secret: process.env.LINKEDIN_CLIENT_SECRET || "",
        }).toString(),
      });

      // Official OpenID Connect UserInfo endpoint — proves ownership only, never scrapes LinkedIn pages
      const userInfo = await fetchExternalJson<{
        sub: string;
        name?: string;
        given_name?: string;
        family_name?: string;
        picture?: string;
        email?: string;
      }>("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenResp.access_token}` },
      });

      const fullName =
        userInfo.name ||
        [userInfo.given_name, userInfo.family_name].filter(Boolean).join(" ") ||
        "LinkedIn Member";

      return {
        providerEnum: "LINKEDIN" as AccountProvider,
        providerAccountId: userInfo.sub,
        username: fullName,
        displayName: fullName,
        avatarUrl: userInfo.picture ?? null,
        profileUrl: "https://www.linkedin.com",
        accessToken: tokenResp.access_token,
        refreshToken: null,
        expiresIn: tokenResp.expires_in ?? null,
        scopes: tokenResp.scope ?? "openid profile email",
        metrics: {
          ownershipVerified: true,
          method: "Sign In with LinkedIn (OpenID Connect)",
        },
      };
    }

    case "github": {
      const tokenResp = await fetchExternalJson<{
        access_token: string;
        scope?: string;
        refresh_token?: string;
        expires_in?: number;
      }>("https://github.com/login/oauth/access_token", {
        method: "POST",
        retries: 0,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID || "",
          client_secret: process.env.GITHUB_CLIENT_SECRET || "",
          code: params.code,
          code_verifier: params.codeVerifier,
          redirect_uri: redirectUri,
        }),
      });

      if (!tokenResp.access_token || (tokenResp.scope || "").split(/[ ,]+/).filter(Boolean).some(s => s !== "offline_access")) {
        throw new Error("GitHub authorization must grant public read-only access only");
      }
      const ghUser = await fetchExternalJson<{
        id: number;
        login: string;
        name: string | null;
        avatar_url: string;
        html_url: string;
      }>("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${tokenResp.access_token}`,
          "User-Agent": "AI-Badge-MVP/0.1",
        },
      });

      return {
        providerEnum: "GITHUB" as AccountProvider,
        providerAccountId: String(ghUser.id),
        username: ghUser.login,
        displayName: ghUser.name || ghUser.login,
        avatarUrl: ghUser.avatar_url,
        profileUrl: ghUser.html_url,
        accessToken: tokenResp.access_token,
        refreshToken: tokenResp.refresh_token ?? null,
        expiresIn: tokenResp.expires_in ?? null,
        scopes: tokenResp.scope ?? "",
        metrics: {},
      };
    }

    case "huggingface": {
      const basicAuth = Buffer.from(
        `${process.env.HF_CLIENT_ID}:${process.env.HF_CLIENT_SECRET}`
      ).toString("base64");
      const tokenResp = await fetchExternalJson<{
        access_token: string;
        expires_in?: number;
        scope?: string;
      }>("https://huggingface.co/oauth/token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: params.code,
          redirect_uri: redirectUri,
          code_verifier: params.codeVerifier || "",
        }).toString(),
      });

      const hfUser = await fetchExternalJson<{
        sub: string;
        preferred_username: string;
        name?: string;
        picture?: string;
        profile?: string;
      }>("https://huggingface.co/oauth/userinfo", {
        headers: { Authorization: `Bearer ${tokenResp.access_token}` },
      });

      return {
        providerEnum: "HUGGINGFACE" as AccountProvider,
        providerAccountId: hfUser.sub,
        username: hfUser.preferred_username,
        displayName: hfUser.name || hfUser.preferred_username,
        avatarUrl: hfUser.picture ?? null,
        profileUrl:
          hfUser.profile || `https://huggingface.co/${hfUser.preferred_username}`,
        accessToken: tokenResp.access_token,
        refreshToken: null,
        expiresIn: tokenResp.expires_in ?? null,
        scopes: tokenResp.scope ?? "openid profile",
        metrics: {},
      };
    }
  }
}

export async function saveConnectedAccountEncrypted(params: {
  userId: string;
  providerEnum: AccountProvider;
  providerAccountId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: number | null;
  scopes: string | null;
  metrics: object;
}) {
  const now = new Date();
  const encryptedAccessToken = params.accessToken
    ? encryptSecret(params.accessToken)
    : null;
  const encryptedRefreshToken = params.refreshToken
    ? encryptSecret(params.refreshToken)
    : null;
  const tokenExpiresAt = params.expiresIn
    ? new Date(now.getTime() + params.expiresIn * 1000)
    : null;

  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${params.userId} FOR UPDATE`;
    const existing = await tx.connectedAccount.findUnique({ where: { userId_provider: { userId: params.userId, provider: params.providerEnum } } });
    const sameIdentity = existing?.providerAccountId === params.providerAccountId;
    return await tx.connectedAccount.upsert({
    where: {
      userId_provider: {
        userId: params.userId,
        provider: params.providerEnum,
      },
    },
    create: {
      userId: params.userId,
      provider: params.providerEnum,
      providerAccountId: params.providerAccountId,
      username: params.username,
      displayName: params.displayName,
      avatarUrl: params.avatarUrl,
      profileUrl: params.profileUrl,
      encryptedAccessToken,
      encryptedRefreshToken: encryptedRefreshToken || (sameIdentity ? existing?.encryptedRefreshToken : null),
      tokenExpiresAt,
      scopes: params.scopes,
      metricsJson: params.metrics,
      isPublic: true,
      verificationMethod: params.accessToken ? "OAUTH" : "PUBLIC_API",
      verifiedAt: params.accessToken ? (sameIdentity ? existing?.verifiedAt ?? now : now) : null,
      metricsVerifiedAt: params.accessToken && ["X", "YOUTUBE"].includes(params.providerEnum) && Object.keys(params.metrics).length > 0 ? now : sameIdentity ? existing?.metricsVerifiedAt : null,
      refreshLeaseId: null, refreshLeaseUntil: null,
      lastSyncedAt: now,
      lastSyncStatus: "OK",
      lastSyncError: null,
    },
    update: {
      providerAccountId: params.providerAccountId,
      username: params.username,
      displayName: params.displayName,
      avatarUrl: params.avatarUrl,
      profileUrl: params.profileUrl,
      encryptedAccessToken,
      encryptedRefreshToken: encryptedRefreshToken || (sameIdentity ? existing?.encryptedRefreshToken : null),
      tokenExpiresAt,
      scopes: params.scopes,
      metricsJson: params.metrics,
      verificationMethod: params.accessToken ? "OAUTH" : "PUBLIC_API",
      verifiedAt: params.accessToken ? (sameIdentity ? existing?.verifiedAt ?? now : now) : null,
      metricsVerifiedAt: params.accessToken && ["X", "YOUTUBE"].includes(params.providerEnum) && Object.keys(params.metrics).length > 0 ? now : sameIdentity ? existing?.metricsVerifiedAt : null,
      refreshLeaseId: null, refreshLeaseUntil: null,
      lastSyncedAt: now,
      lastSyncStatus: "OK",
      lastSyncError: null,
    },
  });
  });
}

/**
 * Daily refresh routine for a single user across all bound accounts (X, YouTube, LinkedIn, GitHub, HuggingFace).
 * On failure, retains last known good metrics & marks STALE without failing the entire batch.
 */
export async function refreshAllUserPlatforms(
  userId: string,
  force: boolean = false,
  deadlineMs = Infinity
) {
  const accounts = await prisma.connectedAccount.findMany({
    where: { userId },
  });

  const results: Record<string, { status: string; error?: string }> = {};

  for (const acc of accounts) {
    if (Date.now() >= deadlineMs - 1000) { results[acc.provider] = { status: "DEFERRED" }; continue; }
    if (acc.lastSyncStatus === "REAUTH_REQUIRED") { results[acc.provider] = { status: "REAUTH_REQUIRED" }; continue; }
    const isFresh =
      !force &&
      acc.lastSyncedAt &&
      Date.now() - acc.lastSyncedAt.getTime() < 24 * 60 * 60 * 1000;
    if (isFresh && acc.provider !== "GITHUB" && acc.provider !== "HUGGINGFACE") {
      results[acc.provider] = { status: "SKIPPED_FRESH" };
      continue;
    }

    let expectedAccessToken = acc.encryptedAccessToken;
    try {
      if (acc.provider === "GITHUB") {
        const snapshot = await syncGithubForUser({ userId, force });
        results.GITHUB = { status: snapshot.syncStatus };
      } else if (acc.provider === "HUGGINGFACE") {
        const snapshot = await syncHuggingFaceForUser({ userId, force });
        results.HUGGINGFACE = { status: snapshot.syncStatus };
      } else if (acc.provider === "X" && acc.encryptedAccessToken) {
        const refreshed = await refreshProviderToken(acc.id);
        const token = refreshed.accessToken;
        expectedAccessToken = refreshed.encryptedAccessToken;
        const resp = await fetchExternalJson<{
          data: {
            public_metrics?: {
              followers_count: number;
              following_count: number;
              tweet_count: number;
            };
          };
        }>(
          "https://api.x.com/2/users/me?user.fields=public_metrics",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!resp.data.public_metrics) throw new Error("X metrics unavailable");
        await prisma.connectedAccount.updateMany({
          where: { id: acc.id, providerAccountId: acc.providerAccountId, encryptedAccessToken: expectedAccessToken },
          data: {
            metricsJson: {
              followersCount: resp.data.public_metrics?.followers_count ?? 0,
              followingCount: resp.data.public_metrics?.following_count ?? 0,
              postsCount: resp.data.public_metrics?.tweet_count ?? 0,
            },
            metricsVerifiedAt: new Date(),
            lastSyncedAt: new Date(),
            lastSyncStatus: "OK",
            lastSyncError: null,
          },
        });
        results.X = { status: "OK" };
      } else if (acc.provider === "YOUTUBE" && acc.encryptedAccessToken) {
        const refreshed = await refreshProviderToken(acc.id);
        const token = refreshed.accessToken;
        expectedAccessToken = refreshed.encryptedAccessToken;
        const yt = await fetchExternalJson<{
          items?: Array<{
            statistics: {
              subscriberCount?: string;
              videoCount?: string;
              viewCount?: string;
            };
          }>;
        }>(
          "https://www.googleapis.com/youtube/v3/channels?part=statistics&mine=true",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const ch = yt.items?.[0];
        if (!ch) throw new Error("YouTube channel unavailable");
        if (ch) {
          await prisma.connectedAccount.updateMany({
            where: { id: acc.id, providerAccountId: acc.providerAccountId, encryptedAccessToken: expectedAccessToken },
            data: {
              metricsJson: {
                subscriberCount: ch.statistics.subscriberCount === undefined ? null : Number(ch.statistics.subscriberCount),
                videoCount: ch.statistics.videoCount === undefined ? null : Number(ch.statistics.videoCount),
                viewCount: ch.statistics.viewCount === undefined ? null : Number(ch.statistics.viewCount),
              },
              metricsVerifiedAt: new Date(),
              lastSyncedAt: new Date(),
              lastSyncStatus: "OK",
              lastSyncError: null,
            },
          });
        }
        results.YOUTUBE = { status: "OK" };
      } else if (acc.provider === "LINKEDIN") {
        // Ownership is not a metric refresh. Never advance its evidence timestamp without a request.
        if (acc.tokenExpiresAt && acc.tokenExpiresAt.getTime() <= Date.now()) throw new OAuthRefreshError("REAUTH_REQUIRED");
        results.LINKEDIN = { status: "OWNERSHIP_ONLY" };
      }
    } catch (err) {
      if (err instanceof OAuthRefreshError && err.code === "REFRESH_BUSY") { results[acc.provider] = { status: "REFRESH_BUSY" }; continue; }
      const reauth = (err instanceof OAuthRefreshError && err.code === "REAUTH_REQUIRED") || (err instanceof Error && /HTTP 401|reauthorization required/.test(err.message));
      const status = reauth ? "REAUTH_REQUIRED" : "STALE";
      // Never persist the provider's body: it may echo credentials or personal data.
      await prisma.connectedAccount.updateMany({ where: { id: acc.id, encryptedAccessToken: expectedAccessToken, refreshLeaseId: null }, data: { lastSyncStatus: status, lastSyncError: reauth ? "Authorization expired. Please reconnect." : "Sync failed. Previous data retained." } });
      results[acc.provider] = { status };

    }
  }

  return results;
}
