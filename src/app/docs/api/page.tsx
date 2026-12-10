import { AgentDocumentation } from "@/components/AgentDocumentation";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { apiReferenceDocs } from "@/lib/agent-reference-docs";
export const dynamic = "force-dynamic";
const description = "REST API: endpoints, required parameters, complete responses, errors, privacy, and rate limits. Public reads require no sign-in.";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "Here REST API — Public profiles & Agent Skills", description, alternates: { canonical: `${base}/docs/api`, types: { "text/markdown": `${base}/docs/api.md` } }, openGraph: { title: "Here REST API — Public profiles & Agent Skills", description, url: `${base}/docs/api`, type: "article" } };
}
export default async function Page() {
 const base = await getDynamicAppBaseUrl();
 return <AgentDocumentation markdown={apiReferenceDocs(base)} rawPath="/docs/api.md" base={base} path="/docs/api" description={description} />;
}
