import { NextRequest, NextResponse } from "next/server";
import {
  handleMcpJsonRpcMessage,
  type JsonRpcRequest,
  resolveMcpSessionHeader,
} from "@/lib/mcp-protocol";
import { prismaVerificationStore } from "@/lib/verification-prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId") || "";
  const sseMap = globalThis.__aiBadgeSseStreams;
  const entry = sseMap?.get(sessionId);

  const msg = (await req.json()) as JsonRpcRequest;
  const currentSession = entry?.sessionToken
    ? resolveMcpSessionHeader(entry.sessionToken)
    : null;

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || null;

  const { response, newSessionToken } = await handleMcpJsonRpcMessage(msg, {
    store: prismaVerificationStore,
    session: currentSession,
    userAgent,
    ip,
  });

  if (entry && newSessionToken) {
    entry.sessionToken = newSessionToken;
  }

  if (response !== null && entry) {
    entry.send(JSON.stringify(response));
    return new NextResponse("Accepted", { status: 202 });
  }

  if (response !== null) {
    return NextResponse.json(response, { status: 200 });
  }

  return new NextResponse(null, { status: 202 });
}
