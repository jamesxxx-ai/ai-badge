import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export async function GET() {
 const base = await getDynamicAppBaseUrl();
 return Response.json({ servers: [{ name: "ai-badge", url: `${base}/api/mcp`, transport: "streamable-http", card: `${base}/api/mcp/server-card` }], mcpServers: { "ai-badge": { url: `${base}/api/mcp` } } }, { headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
}
