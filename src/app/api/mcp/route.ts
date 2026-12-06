import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { consumePublicRead } from "@/lib/public-read-limit";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { handleMcpJsonRpcMessage, resolveMcpSessionHeader, SUPPORTED_PROTOCOL_VERSIONS } from "@/lib/mcp-protocol";
import { prismaVerificationStore } from "@/lib/verification-prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BODY_BYTES = 16_384;
const envelope = z.object({
  jsonrpc: z.literal("2.0"), id: z.union([z.string().max(128), z.number().finite()]).optional(),
  method: z.string().min(1).max(128), params: z.record(z.string(), z.unknown()).optional(),
}).strict();

function headers(req: NextRequest) {
  const h: Record<string, string> = { "Cache-Control": "no-store", "Vary": "Origin", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version", "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, RateLimit-Policy, Retry-After" };
  const origin = req.headers.get("origin");
  if (origin) h["Access-Control-Allow-Origin"] = origin;
  return h;
}
function allowedOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Native MCP clients do not send a browser Origin.
  const allowed = [process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin, ...(process.env.MCP_ALLOWED_ORIGINS || "").split(",")];
  return allowed.some(value => { try { return new URL(value.trim()).origin === origin; } catch { return false; } });
}
function failure(req: NextRequest, status: number, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code, message } }, { status, headers: status === 403 ? { "Cache-Control": "no-store" } : headers(req) });
}
export async function OPTIONS(req: NextRequest) {
  if (!allowedOrigin(req)) return failure(req, 403, -32000, "Origin not allowed");
  return new NextResponse(null, { status: 204, headers: headers(req) });
}
export async function POST(req: NextRequest) {
  if (!allowedOrigin(req)) return failure(req, 403, -32000, "Origin not allowed");
  if (req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") return failure(req, 415, -32600, "Content-Type must be application/json");
  const accept = req.headers.get("accept") || "";
  if (!accept.includes("application/json") || !accept.includes("text/event-stream")) return failure(req, 406, -32600, "Accept must include application/json and text/event-stream");
  const version = req.headers.get("mcp-protocol-version");
  if (version && !SUPPORTED_PROTOCOL_VERSIONS.includes(version)) return failure(req, 400, -32600, "Unsupported MCP-Protocol-Version");
  let body: unknown;
  try {
    const reader = req.body?.getReader();
    if (!reader) return failure(req, 400, -32700, "Empty request body");
    const chunks: Uint8Array[] = []; let bytes = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) { await reader.cancel(); return failure(req, 413, -32600, "Request too large"); }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return failure(req, 400, -32700, "Invalid JSON"); }
  const parsed = envelope.safeParse(body);
  if (!parsed.success) return failure(req, 400, -32600, "Expected one valid JSON-RPC request or notification; batches are not supported");
  const msg = parsed.data;
  const sessionHeader = req.headers.get("mcp-session-id");
  try {
    const quota = await consumePublicRead(req);
    if (!quota.allowed) return NextResponse.json({ jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32029, message: "Request quota exhausted; wait for Retry-After.", data: { code: "RATE_LIMITED", retryAfterSeconds: quota.retryAfterSec } } }, { status: 429, headers: { ...headers(req), ...quota.headers } });
    const session = resolveMcpSessionHeader(sessionHeader);
    if (sessionHeader && !session) return failure(req, 404, -32000, "MCP session expired or invalid; initialize again");
    if (msg.method !== "initialize" && !session) return failure(req, 400, -32000, "Initialize first and include Mcp-Session-Id");
    if (session && msg.method === "initialize") return failure(req, 400, -32600, "Initialize without an existing session header");
    if (session && version && session.protocolVersion !== version) return failure(req, 400, -32600, "Protocol version differs from the initialized session");
    if (msg.method === "initialize" && msg.id === undefined) return failure(req, 400, -32600, "initialize requires a request id");
    const { response, newSessionToken } = await handleMcpJsonRpcMessage(msg, {
      store: prismaVerificationStore, session, baseUrl: await getDynamicAppBaseUrl(),
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
      userAgent: req.headers.get("user-agent")?.slice(0, 255),
    });
    const h: Record<string, string> = { ...headers(req), ...quota.headers };
    h["MCP-Protocol-Version"] = session?.protocolVersion || (response?.result as { protocolVersion?: string } | undefined)?.protocolVersion || SUPPORTED_PROTOCOL_VERSIONS[0];
    if (newSessionToken) h["Mcp-Session-Id"] = newSessionToken;
    if (!response) return new NextResponse(null, { status: 202, headers: h });
    return NextResponse.json(response, { headers: h });
  } catch {
    const response = failure(req, 503, -32603, "MCP service unavailable; retry later");
    response.headers.set("Retry-After", "30"); return response;
  }
}
// No server-initiated events or process-local streams: safe across serverless instances.
export async function GET(req: NextRequest) {
  if (!allowedOrigin(req)) return failure(req, 403, -32000, "Origin not allowed");
  return new NextResponse(null, { status: 405, headers: { ...headers(req), Allow: "POST, OPTIONS" } });
}
export const DELETE = GET;
