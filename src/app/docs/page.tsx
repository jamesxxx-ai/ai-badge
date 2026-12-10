import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentDocs } from "@/lib/agent-docs";
export const dynamic = "force-dynamic";
const description = "Here developer docs: read public pages and Agent Skills anonymously through REST, MCP, or first-call examples.";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "Here API & MCP documentation", description, alternates: { canonical: `${base}/docs`, types: { "text/markdown": `${base}/docs.md` } }, openGraph: { title: "Here API & MCP documentation", description, url: `${base}/docs`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={agentDocs(base)} rawPath="/docs.md" base={base} path="/docs" description={description} />;
}
