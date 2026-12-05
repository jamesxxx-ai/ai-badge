import { NextResponse } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

declare global {
  // eslint-disable-next-line no-var
  var __aiBadgeSseStreams:
    | Map<
        string,
        {
          send: (data: string) => void;
          sessionToken?: string;
        }
      >
    | undefined;
}

function getSseMap() {
  if (!globalThis.__aiBadgeSseStreams) {
    globalThis.__aiBadgeSseStreams = new Map();
  }
  return globalThis.__aiBadgeSseStreams;
}

export async function GET() {
  const sessionId = crypto.randomUUID();
  const encoder = new TextEncoder();
  const sseMap = getSseMap();
  const endpointPath = `/api/mcp/messages?sessionId=${sessionId}`;

  const stream = new ReadableStream({
    start(controller) {
      const send = (jsonStr: string) => {
        try {
          controller.enqueue(encoder.encode(`event: message\ndata: ${jsonStr}\n\n`));
        } catch {
          sseMap.delete(sessionId);
        }
      };

      sseMap.set(sessionId, { send });
      controller.enqueue(
        encoder.encode(`event: endpoint\ndata: ${endpointPath}\n\n`)
      );
    },
    cancel() {
      sseMap.delete(sessionId);
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
