import { getDynamicAppBaseUrl } from "./request-origin";
import { agentReadHeaders } from "./agent-manifest";
export async function textDocument(build: (base: string) => string, mime = "text/markdown") {
 return new Response(build(await getDynamicAppBaseUrl()), { headers: { ...agentReadHeaders, "Content-Type": `${mime}; charset=utf-8`, Vary: "Accept", Link: '</openapi.json>; rel="service-desc", </docs>; rel="service-doc"' } });
}
