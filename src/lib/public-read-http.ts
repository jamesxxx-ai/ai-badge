import { AgentReadError, agentErrorResponse } from "./agent-reader";
import { consumePublicRead } from "./public-read-limit";

export const PUBLIC_API_VERSION = "1";
export const publicApiHeaders = {
  "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "AI-Badge-API-Version": PUBLIC_API_VERSION,
  "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, AI-Badge-API-Version",
  "Access-Control-Expose-Headers": "AI-Badge-API-Version, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, RateLimit-Policy, Retry-After, Content-Disposition, Link",
  Link: '</openapi.json>; rel="service-desc", </docs.md>; rel="service-doc"',
};
export async function publicRead(req: Request, run: () => Promise<Response>, consume = consumePublicRead) {
  let quotaHeaders: Record<string, string> = {};
  let response: Response;
  try {
    const quota = await consume(req);
    quotaHeaders = quota.headers;
    if (!quota.allowed) throw new AgentReadError(429, "RATE_LIMITED", "Read quota exhausted. Wait for Retry-After before retrying.");
    const version = req.headers.get("ai-badge-api-version");
    if (version && version !== PUBLIC_API_VERSION) throw new AgentReadError(400, "UNSUPPORTED_VERSION", "Use AI-Badge-API-Version: 1 or the /api/v1/ routes.");
    response = await run();
  } catch (e) { response = agentErrorResponse(e); }
  for (const [key, value] of Object.entries({ ...publicApiHeaders, ...quotaHeaders })) response.headers.set(key, value);
  response.headers.append("Vary", "AI-Badge-API-Version");
  return response;
}
export function publicReadOptions() { return new Response(null, { status: 204, headers: publicApiHeaders }); }
export function publicReadMethodNotAllowed(req: Request) {
  return publicRead(req, async () => new Response(JSON.stringify({ error: "This endpoint is read-only. Use GET.", code: "METHOD_NOT_ALLOWED", docs: "/docs" }), { status: 405, headers: { "Content-Type": "application/json", Allow: "GET, HEAD, OPTIONS" } }));
}
