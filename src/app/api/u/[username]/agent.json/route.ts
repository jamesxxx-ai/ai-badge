import { NextRequest, NextResponse } from "next/server";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders, buildAgentManifest } from "@/lib/agent-manifest";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest, context: { params: Promise<{ username: string }> }) {
  const { username } = await context.params;
  const profile = await loadPublicProfileByUsername(username);
  if (!profile || !profile.visibility.allowAgentRead) {
    return NextResponse.json({ error: "Agent collection unavailable" }, { status: 404, headers: agentReadHeaders });
  }
  const selectedId = req.nextUrl.searchParams.get("tool");
  const items = selectedId ? profile.selfReported.creations.filter(item => item.id === selectedId) : profile.selfReported.creations;
  if (selectedId && !items.length) return NextResponse.json({ error: "Tool unavailable" }, { status: 404, headers: agentReadHeaders });
  return NextResponse.json(buildAgentManifest(profile.user.username, items, await getDynamicAppBaseUrl(), profile.user.id === "public-demo"), { headers: agentReadHeaders });
}
