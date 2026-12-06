import { getDynamicAppBaseUrl } from "./request-origin";
import { agentReadHeaders } from "./agent-manifest";
export async function textDocument(build: (base: string) => string, mime = "text/markdown", canonical = "/docs.md") {
 const base = await getDynamicAppBaseUrl();
 const text = build(base);
 const title = text.match(/^# (.+)$/m)?.[1] || "AI Badge";
 const body = mime === "text/markdown" && !text.startsWith("---\n") ? `---\ntitle: ${JSON.stringify(title)}\ndescription: "Public AI Badge API and reusable tools; author visibility controls apply."\ncanonical: ${JSON.stringify(base + canonical)}\nlast-updated: "2026-12-07"\n---\n\n${text}` : text;
 return new Response(body, { headers: { ...agentReadHeaders, "Content-Type": `${mime}; charset=utf-8`, Vary: "Accept", Link: '</openapi.json>; rel="service-desc", </docs>; rel="service-doc"' } });
}
