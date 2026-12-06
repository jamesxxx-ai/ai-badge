import { publicRead, publicReadOptions, publicReadMethodNotAllowed } from "@/lib/public-read-http";
import { readAgentProfile, agentErrorResponse } from "@/lib/agent-reader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET(req: Request, context: { params: Promise<{ username: string }> }) {
 return publicRead(req, async () => {
 try { const { username } = await context.params; return Response.json(await readAgentProfile(username, await getDynamicAppBaseUrl()), { headers: agentReadHeaders }); }
 catch (e) { return agentErrorResponse(e); }
 });
}

export const OPTIONS = publicReadOptions;
export const POST = publicReadMethodNotAllowed;
export const PUT = publicReadMethodNotAllowed;
export const PATCH = publicReadMethodNotAllowed;
export const DELETE = publicReadMethodNotAllowed;
