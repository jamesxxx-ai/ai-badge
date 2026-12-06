import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({ error: "Legacy SSE is unavailable. Use Streamable HTTP at /api/mcp.", endpoint: "/api/mcp" }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
