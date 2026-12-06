import { publicRead, publicReadOptions, publicReadMethodNotAllowed } from "@/lib/public-read-http";
import { apiIndex } from "@/lib/agent-discovery";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { isPublicPreview } from "@/lib/deployment-mode";
export const dynamic = "force-dynamic";
export async function GET(req: Request) { return publicRead(req, async () => Response.json(apiIndex(await getDynamicAppBaseUrl(), isPublicPreview()), { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } })); }

export const OPTIONS = publicReadOptions;
export const POST = publicReadMethodNotAllowed;
export const PUT = publicReadMethodNotAllowed;
export const PATCH = publicReadMethodNotAllowed;
export const DELETE = publicReadMethodNotAllowed;
