import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { prismaVerificationStore } from "./verification-prisma";
import { isPublicPreview } from "./deployment-mode";
import { checkRateLimit } from "./rate-limit";

export const PUBLIC_READ_LIMIT = 240;
export const PUBLIC_READ_WINDOW_MS = 60_000;

export function trustedClientAddress(req: Request) {
  const forwarded = process.env.VERCEL === "1" ? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : "";
  return forwarded && isIP(forwarded) ? forwarded : "shared-host";
}
export function publicReadKey(req: Request) {
  const identity = trustedClientAddress(req);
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

export async function consumePublicSearch(req: Request) {
  const nowMs=Date.now(),identity=publicReadKey(req).replace('public-read:','public-search:');
  const run=(suffix:string,limit:number,windowMs:number)=>{
    const options={key:`${identity}:${suffix}`,limit,windowMs,nowMs};
    return isPublicPreview()?Promise.resolve(checkRateLimit(options)):prismaVerificationStore.rateLimit(options);
  };
  const minute=await run('minute',30,60_000);
  const day=minute.allowed?await run('day',500,86_400_000):null;
  const chosen=day&&!day.allowed?day:minute,limit=day&&!day.allowed?500:30;
  const allowed=minute.allowed&&(day?.allowed??false);
  return {...chosen,allowed,headers:{'RateLimit-Limit':String(limit),'RateLimit-Remaining':String(chosen.remaining),
    'RateLimit-Reset':String(Math.max(1,Math.ceil((chosen.resetAtMs-nowMs)/1000))),
    'RateLimit-Policy':'30;w=60, 500;w=86400',...(!allowed?{'Retry-After':String(chosen.retryAfterSec)}:{})}};
}
