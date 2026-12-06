import { readAgentContent, AgentReadError, agentErrorResponse } from "@/lib/agent-reader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, context: { params: Promise<{ username: string; id: string }> }) {
 try { const { username, id } = await context.params;
  const { tool, content } = await readAgentContent(username, id, await getDynamicAppBaseUrl());
  if (content === null) throw new AgentReadError(404, "NOT_FOUND", "External tool; use the collection entry URL.");
  return new Response(content, { headers: { ...agentReadHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${tool.entry.filename}"` } });
 } catch (e) { return agentErrorResponse(e); }
}
