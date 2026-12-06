import { randomUUID } from "node:crypto";
import { prisma } from "../db";
import { decryptSecret, encryptSecret } from "../crypto";

export class OAuthRefreshError extends Error {
  constructor(public code: "REAUTH_REQUIRED" | "REFRESH_BUSY" | "REFRESH_FAILED") { super(code); }
}
/** Never log token responses or retry a rotating grant after an ambiguous network failure. */
export async function exchangeRefreshToken(provider: "X" | "YOUTUBE", refreshToken: string, fetcher: typeof fetch = fetch) {
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken });
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (provider === "X") {
    if (!process.env.X_CLIENT_ID || !process.env.X_CLIENT_SECRET) throw new OAuthRefreshError("REFRESH_FAILED");
    headers.Authorization = `Basic ${Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString("base64")}`;
  } else {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) throw new OAuthRefreshError("REFRESH_FAILED");
    body.set("client_id", process.env.GOOGLE_CLIENT_ID); body.set("client_secret", process.env.GOOGLE_CLIENT_SECRET);
  }
  const response = await fetcher(provider === "X" ? "https://api.x.com/2/oauth2/token" : "https://oauth2.googleapis.com/token", {
    method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (data.error === "invalid_grant") throw new OAuthRefreshError("REAUTH_REQUIRED");
  if (!response.ok || typeof data.access_token !== "string" || !data.access_token || !Number.isFinite(data.expires_in) || data.expires_in <= 0) throw new OAuthRefreshError("REFRESH_FAILED");
  return { accessToken: data.access_token as string, refreshToken: typeof data.refresh_token === "string" && data.refresh_token ? data.refresh_token : refreshToken, expiresIn: data.expires_in as number };
}

/** Lease spans the external redemption; CAS prevents a concurrent reconnect from being overwritten. */
export async function refreshProviderToken(id: string) {
  const account = await prisma.connectedAccount.findUnique({ where: { id } });
  if (!account?.encryptedAccessToken || account.lastSyncStatus === "REAUTH_REQUIRED") throw new OAuthRefreshError("REAUTH_REQUIRED");
  if (!account.tokenExpiresAt || account.tokenExpiresAt.getTime() > Date.now() + 300_000) return { accessToken: decryptSecret(account.encryptedAccessToken), encryptedAccessToken: account.encryptedAccessToken };
  if (!["X", "YOUTUBE"].includes(account.provider) || !account.encryptedRefreshToken) {
    await prisma.connectedAccount.updateMany({ where: { id, encryptedAccessToken: account.encryptedAccessToken }, data: { lastSyncStatus: "REAUTH_REQUIRED", lastSyncError: "请重新授权" } });
    throw new OAuthRefreshError("REAUTH_REQUIRED");
  }
  const lease = randomUUID();
  const claimed = await prisma.connectedAccount.updateMany({
    where: { id, encryptedAccessToken: account.encryptedAccessToken, encryptedRefreshToken: account.encryptedRefreshToken, OR: [{ refreshLeaseUntil: null }, { refreshLeaseUntil: { lt: new Date() } }] },
    data: { refreshLeaseId: lease, refreshLeaseUntil: new Date(Date.now() + 30_000) },
  });
  if (!claimed.count) throw new OAuthRefreshError("REFRESH_BUSY");
  try {
    const tokens = await exchangeRefreshToken(account.provider as "X" | "YOUTUBE", decryptSecret(account.encryptedRefreshToken));
    const encryptedAccessToken = encryptSecret(tokens.accessToken);
    const saved = await prisma.connectedAccount.updateMany({ where: { id, refreshLeaseId: lease, encryptedRefreshToken: account.encryptedRefreshToken }, data: {
      encryptedAccessToken, encryptedRefreshToken: encryptSecret(tokens.refreshToken),
      tokenExpiresAt: new Date(Date.now() + tokens.expiresIn * 1000), refreshLeaseId: null, refreshLeaseUntil: null,
    } });
    if (!saved.count) throw new OAuthRefreshError("REFRESH_BUSY");
    return { accessToken: tokens.accessToken, encryptedAccessToken };
  } catch (error) {
    if (error instanceof OAuthRefreshError && error.code === "REAUTH_REQUIRED") {
      await prisma.connectedAccount.updateMany({ where: { id, refreshLeaseId: lease }, data: { lastSyncStatus: "REAUTH_REQUIRED", lastSyncError: "授权失效，请重新授权" } });
    }
    throw error instanceof OAuthRefreshError ? error : new OAuthRefreshError("REFRESH_FAILED");
  } finally {
    await prisma.connectedAccount.updateMany({ where: { id, refreshLeaseId: lease }, data: { refreshLeaseId: null, refreshLeaseUntil: null } });
  }
}
