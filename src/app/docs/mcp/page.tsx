import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { mcpReferenceDocs } from "@/lib/agent-reference-docs";
export const dynamic = "force-dynamic";
const description = "MCP server: client setup, handshake steps, complete read-tool input/output schemas, and real response examples.";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "Here MCP server — Setup, tools & response schemas", description, alternates: { canonical: `${base}/docs/mcp`, types: { "text/markdown": `${base}/docs/mcp.md` } }, openGraph: { title: "Here MCP server — Setup, tools & response schemas", description, url: `${base}/docs/mcp`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={mcpReferenceDocs(base)} rawPath="/docs/mcp.md" base={base} path="/docs/mcp" description={description} />;
}
