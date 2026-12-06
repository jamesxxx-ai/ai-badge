import { readAgentProfile, agentErrorResponse } from "@/lib/agent-reader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, context: { params: Promise<{ username: string }> }) {
 try { const { username } = await context.params; return Response.json(await readAgentProfile(username, await getDynamicAppBaseUrl()), { headers: agentReadHeaders }); }
 catch (e) { return agentErrorResponse(e); }
}
