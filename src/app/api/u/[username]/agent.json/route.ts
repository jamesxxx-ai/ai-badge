import { publicRead, publicReadOptions, publicReadMethodNotAllowed } from "@/lib/public-read-http";
import { NextRequest } from "next/server";
import { readAgentCollection, agentErrorResponse } from "@/lib/agent-reader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest, context: { params: Promise<{ username: string }> }) {
 return publicRead(req, async () => {
 try { const { username } = await context.params; return Response.json(await readAgentCollection(username, await getDynamicAppBaseUrl(), req.nextUrl.searchParams.get("tool") || undefined), { headers: agentReadHeaders }); }
 catch (e) { return agentErrorResponse(e); }
 });
}

export const OPTIONS = publicReadOptions;
export const POST = publicReadMethodNotAllowed;
export const PUT = publicReadMethodNotAllowed;
export const PATCH = publicReadMethodNotAllowed;
export const DELETE = publicReadMethodNotAllowed;
