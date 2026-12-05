import { NextResponse } from "next/server";

/**
 * Phase 2 Reserved API Endpoints Placeholder:
 * 1. Official Tool OAuth & Paid Subscription Verification
 * 2. npm & PyPI Package Download Sync
 * 3. ORCID Academic Publications Sync
 * 4. Global Leaderboard & Filter Users by AI Tool
 */
export async function GET() {
  return NextResponse.json(
    {
      phase: 2,
      status: "reserved_not_implemented_in_mvp",
      reservedModules: [
        "official_tool_oauth_and_paid_verification",
        "npm_and_pypi_packages",
        "orcid_publications",
        "agent_readonly_mcp_and_json",
        "leaderboard_and_tool_directory",
      ],
    },
    { status: 501 }
  );
}
