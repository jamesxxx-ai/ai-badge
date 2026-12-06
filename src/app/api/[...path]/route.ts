import { AgentReadError } from "@/lib/agent-reader";
import { publicRead, publicReadOptions } from "@/lib/public-read-http";
export const dynamic = "force-dynamic";
export function GET(req: Request) { return publicRead(req, async () => { throw new AgentReadError(404, "NOT_FOUND", "Unknown API endpoint. Discover supported operations at /openapi.json."); }); }
export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
export const OPTIONS = publicReadOptions;
