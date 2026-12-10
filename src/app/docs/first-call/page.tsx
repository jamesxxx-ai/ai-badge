import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { firstCallDocs } from "@/lib/agent-first-call";
export const dynamic = "force-dynamic";
const description = "First call: fetch an example Skill with curl or Node.js, verify its content hash, and handle API / MCP errors. No SDK required.";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "Here first call — Complete API & MCP examples", description, alternates: { canonical: `${base}/docs/first-call`, types: { "text/markdown": `${base}/docs/first-call.md` } }, openGraph: { title: "Here first call — Complete API & MCP examples", description, url: `${base}/docs/first-call`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={firstCallDocs(base)} rawPath="/docs/first-call.md" base={base} path="/docs/first-call" description={description} />;
}
