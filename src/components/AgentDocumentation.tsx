import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Navbar } from "@/components/Navbar";

export const documentationLinks = [
  ["/docs", "接入概览"], ["/docs/people", "找人、服务与核验"], ["/docs/api", "REST API"],
  ["/docs/mcp", "MCP Server"], ["/docs/first-call", "首次调用 / First call"],
] as const;

/** Server-rendered semantic HTML from the same source as the Markdown endpoints. */
export function AgentDocumentation({ markdown, rawPath, base, path, description }: {
  markdown: string; rawPath: string; base: string; path: string; description: string;
}) {
  const title = markdown.match(/^# (.+)$/m)?.[1] || "AI Badge documentation";
  return <><Navbar /><main className="mx-auto max-w-4xl px-5 py-10">
    <nav aria-label="文档导航" className="mb-6 flex flex-wrap gap-4 text-sm text-cyan-300">
      <Link href="/">AI Badge 首页</Link>
      {documentationLinks.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="underline">{label}</Link>)}
    </nav>
    <p className="mb-5 text-slate-300">{description}</p>
    <nav aria-label="机器可读格式" className="mb-8 flex flex-wrap gap-4 text-sm text-cyan-300">
      <a href={rawPath} className="underline">本页 Markdown</a><a href="/openapi.json" className="underline">OpenAPI 3.1</a>
      <a href="/docs/mcp-tools.json" className="underline">MCP 参数与返回 Schema</a><a href="/docs/examples.json" className="underline">完整返回示例 JSON</a>
    </nav>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "TechArticle", headline: title, description,
      url: base + path, inLanguage: "en", isPartOf: { "@type": "WebSite", name: "AI Badge", url: base },
      about: { "@type": "SoftwareApplication", name: "AI Badge", url: base },
    }).replace(/</g, "\\u003c") }} />
    <article lang="en" className="agent-document"><Markdown remarkPlugins={[remarkGfm]}>{markdown}</Markdown></article>
  </main></>;
}
