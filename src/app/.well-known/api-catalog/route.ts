import { apiCatalog } from "@/lib/agent-discovery";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json(apiCatalog(await getDynamicAppBaseUrl()), { headers: { "Content-Type": "application/linkset+json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", Link: '</openapi.json>; rel="service-desc", </docs>; rel="service-doc"' } }); }
