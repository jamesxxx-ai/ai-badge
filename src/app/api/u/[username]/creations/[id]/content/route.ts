import { NextRequest } from "next/server";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { creationExport } from "@/lib/ai-creations";
import { agentReadHeaders } from "@/lib/agent-manifest";

export const dynamic = "force-dynamic";
export async function GET(_req: NextRequest, context: { params: Promise<{ username: string; id: string }> }) {
  const { username, id } = await context.params;
  const profile = await loadPublicProfileByUsername(username);
  const item = profile?.visibility.allowAgentRead
    ? profile.selfReported.creations.find(item => item.id === id && item.delivery === "INLINE") : undefined;
  if (!item) return new Response("Resource unavailable", { status: 404, headers: agentReadHeaders });
  const exported = creationExport(item);
  return new Response(exported.text, { headers: {
    ...agentReadHeaders, "Content-Type": "text/plain; charset=utf-8",
    "Content-Disposition": `attachment; filename="${exported.filename}"`,
  } });
}
