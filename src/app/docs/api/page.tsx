import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { apiReferenceDocs } from "@/lib/agent-reference-docs";
export const dynamic = "force-dynamic";
const description = "REST API：接口路径、必填参数、完整返回示例、错误码、隐私和限流。公开读取无需登录。";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "AI Badge REST API 文档 — 公开名片与 Agent Skills", description, alternates: { canonical: `${base}/docs/api`, types: { "text/markdown": `${base}/docs/api.md` } }, openGraph: { title: "AI Badge REST API 文档 — 公开名片与 Agent Skills", description, url: `${base}/docs/api`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={apiReferenceDocs(base)} rawPath="/docs/api.md" base={base} path="/docs/api" description={description} />;
}
