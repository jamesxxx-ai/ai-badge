import { NextRequest, NextResponse } from "next/server";
import {
  handleMcpJsonRpcMessage,
  type JsonRpcRequest,
  resolveMcpSessionHeader,
} from "@/lib/mcp-protocol";
import { prismaVerificationStore } from "@/lib/verification-prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON body" },
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const sessionHeader =
    req.headers.get("mcp-session-id") || req.headers.get("Mcp-Session-Id");
  let currentSession = resolveMcpSessionHeader(sessionHeader);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || null;

  const isBatch = Array.isArray(body);
  const messages: JsonRpcRequest[] = isBatch
    ? (body as JsonRpcRequest[])
    : [body as JsonRpcRequest];

  let issuedSessionToken: string | undefined;
  const responses = [];

  for (const msg of messages) {
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      responses.push({
        jsonrpc: "2.0",
        id: (msg as { id?: string | number | null })?.id ?? null,
        error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
      });
      continue;
    }

    const { response, newSessionToken } = await handleMcpJsonRpcMessage(msg, {
      store: prismaVerificationStore,
      session: currentSession,
      userAgent,
      ip,
    });

    if (newSessionToken) {
      issuedSessionToken = newSessionToken;
      currentSession = resolveMcpSessionHeader(newSessionToken);
    }

    if (response !== null) {
      responses.push(response);
    }
  }

  const headers: Record<string, string> = {
    ...CORS_HEADERS,
  };
  if (issuedSessionToken) {
    headers["Mcp-Session-Id"] = issuedSessionToken;
  } else if (sessionHeader) {
    headers["Mcp-Session-Id"] = sessionHeader;
  }

  // Notifications-only request -> 202 Accepted with empty body per Streamable HTTP spec
  if (responses.length === 0) {
    return new NextResponse(null, { status: 202, headers });
  }

  const payload = isBatch ? responses : responses[0];
  return NextResponse.json(payload, { status: 200, headers });
}

export async function GET(req: NextRequest) {
  const accept = req.headers.get("accept") || "";
  if (accept.includes("text/event-stream")) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(": ai-badge streamable-http ready\n\n"));
      },
    });
    return new NextResponse(stream, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  return NextResponse.json(
    {
      name: "ai-badge",
      version: "0.1.0",
      transport: "MCP Streamable HTTP (2025-11-25 / Stateless compatible)",
      endpoint: "/api/mcp",
      legacySseEndpoint: "/api/mcp/sse",
      tools: ["verify"],
      privacyNotice:
        "This MCP server ONLY validates one-time verification codes and handshake clientInfo (name/version). Zero conversation content is ever transmitted or stored.",
    },
    { status: 200, headers: CORS_HEADERS }
  );
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
