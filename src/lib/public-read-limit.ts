import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { prismaVerificationStore } from "./verification-prisma";
import { isPublicPreview } from "./deployment-mode";
import { checkRateLimit } from "./rate-limit";

export const PUBLIC_READ_LIMIT = 240;
export const PUBLIC_READ_WINDOW_MS = 60_000;

export function publicReadKey(req: Request) {
  // Vercel overwrites this header at ingress. Other hosts share a conservative bucket;
  // never trust a caller-provided IP header on an unconfigured self-hosted server.
  const forwarded = process.env.VERCEL === "1" ? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : "";
  const identity = forwarded && isIP(forwarded) ? forwarded : "shared-host";
  const secret = process.env.APP_SECRET;
  if (!secret && !isPublicPreview()) throw new Error("APP_SECRET required for read limits");
  return `public-read:${createHmac("sha256", secret || "synthetic-preview").update(identity).digest("hex")}`;
}

export async function consumePublicRead(req: Request) {
  const nowMs = Date.now();
  const options = { key: publicReadKey(req), limit: PUBLIC_READ_LIMIT, windowMs: PUBLIC_READ_WINDOW_MS, nowMs };
  const result = isPublicPreview() ? checkRateLimit(options) : await prismaVerificationStore.rateLimit(options);
  const reset = Math.max(1, Math.ceil((result.resetAtMs - nowMs) / 1000));
  return { ...result, headers: {
    "RateLimit-Limit": String(PUBLIC_READ_LIMIT), "RateLimit-Remaining": String(result.remaining), "RateLimit-Reset": String(reset),
    "RateLimit-Policy": `${PUBLIC_READ_LIMIT};w=60`,
    ...(result.allowed ? {} : { "Retry-After": String(result.retryAfterSec) }),
  } };
}
