import { firstCallExamples } from "@/lib/agent-first-call";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentReadHeaders } from "@/lib/agent-manifest";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json(firstCallExamples(await getDynamicAppBaseUrl()), { headers: agentReadHeaders }); }
