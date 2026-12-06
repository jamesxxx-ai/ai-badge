import { headers } from "next/headers";

/**
 * Dynamically resolves the public origin (supporting Cloudflare Tunnel, ngrok, Vercel, or localhost)
 * so Open Graph image tags, X share links, and MCP endpoints always match the visitor's URL.
 */
export async function getDynamicAppBaseUrl(): Promise<string> {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_APP_URL) return new URL(process.env.NEXT_PUBLIC_APP_URL).origin;
  try {
    const h = await headers();
    const forwardedHost = h.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || h.get("host")?.trim();
    if (host) {
      const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const isLocal =
        host.startsWith("localhost") || host.startsWith("127.0.0.1");
      const proto = forwardedProto || (isLocal ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // Fallback outside request scope
  }
  return (
    process.env.PUBLIC_SHARE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}
