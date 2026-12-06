import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { firstCallDocs } from "@/lib/agent-first-call";
export const dynamic = "force-dynamic";
const description = "First call：无需 SDK，通过 curl 或 Node.js 获取示例 Skill、验证内容哈希并处理 API / MCP 错误。";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "AI Badge 首次调用 — 获取 Skill 的完整 API 与 MCP 示例", description, alternates: { canonical: `${base}/docs/first-call`, types: { "text/markdown": `${base}/docs/first-call.md` } }, openGraph: { title: "AI Badge 首次调用 — 获取 Skill 的完整 API 与 MCP 示例", description, url: `${base}/docs/first-call`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={firstCallDocs(base)} rawPath="/docs/first-call.md" base={base} path="/docs/first-call" description={description} />;
}
