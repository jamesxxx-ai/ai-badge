import { getCurrentUser } from "@/lib/auth";
import { usageContext } from "@/lib/tool-usage";
import { publicRead, publicReadOptions, publicReadMethodNotAllowed } from "@/lib/public-read-http";
import { readAgentContent, AgentReadError, agentErrorResponse } from "@/lib/agent-reader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET(req: Request, context: { params: Promise<{ username: string; id: string }> }) {
 return publicRead(req, async () => {
 try { const { username, id } = await context.params;
  const { tool, content } = await readAgentContent(username, id, await getDynamicAppBaseUrl(), usageContext(req, "REST_CONTENT", req.headers.has("cookie") ? (await getCurrentUser())?.id : undefined));
  if (content === null) throw new AgentReadError(404, "NOT_FOUND", "External tool; use the collection entry URL.");
  return new Response(content, { headers: { ...agentReadHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${tool.entry.filename}"` } });
 } catch (e) { return agentErrorResponse(e); }
 });
}

export const OPTIONS = publicReadOptions;
export const POST = publicReadMethodNotAllowed;
export const PUT = publicReadMethodNotAllowed;
export const PATCH = publicReadMethodNotAllowed;
export const DELETE = publicReadMethodNotAllowed;
