import { ardCatalog } from "@/lib/agent-discovery";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json(ardCatalog(await getDynamicAppBaseUrl()), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", Link: '</openapi.json>; rel="service-desc", </docs>; rel="service-doc"' } }); }
