import { NextRequest, NextResponse } from "next/server";

/**
 * Phase 2 Reserved Endpoint: /api/u/[username]/agent.json
 * Structured JSON & read-only MCP profile strictly scoped to user's public fields (allowAgentRead).
 * Reserved interface position per Phase 2 specification.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  return NextResponse.json(
    {
      schemaVersion: "2.0-reserved",
      username,
      status: "reserved_for_phase_2",
      note: "Agent-readable structured profile JSON & read-only MCP interface reserved for Phase 2.",
    },
    { status: 501 }
  );
}
