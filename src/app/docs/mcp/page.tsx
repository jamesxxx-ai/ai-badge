import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { mcpReferenceDocs } from "@/lib/agent-reference-docs";
export const dynamic = "force-dynamic";
const description = "MCP Server：客户端配置、握手步骤、三个只读工具的完整输入输出 Schema，以及真实返回示例。";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "AI Badge MCP Server 文档 — 配置、工具与返回 Schema", description, alternates: { canonical: `${base}/docs/mcp`, types: { "text/markdown": `${base}/docs/mcp.md` } }, openGraph: { title: "AI Badge MCP Server 文档 — 配置、工具与返回 Schema", description, url: `${base}/docs/mcp`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={mcpReferenceDocs(base)} rawPath="/docs/mcp.md" base={base} path="/docs/mcp" description={description} />;
}
