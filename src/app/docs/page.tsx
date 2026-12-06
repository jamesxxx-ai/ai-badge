import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentDocs } from "@/lib/agent-docs";
export const dynamic = "force-dynamic";
const description = "AI Badge 开发者文档：匿名读取公开 AI 名片和 Agent Skills，使用 REST API、MCP Server 或首次调用示例。";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "AI Badge API 与 MCP 接入文档", description, alternates: { canonical: `${base}/docs`, types: { "text/markdown": `${base}/docs.md` } }, openGraph: { title: "AI Badge API 与 MCP 接入文档", description, url: `${base}/docs`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={agentDocs(base)} rawPath="/docs.md" base={base} path="/docs" description={description} />;
}
