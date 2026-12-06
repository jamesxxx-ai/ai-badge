import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { agentDocs } from "@/lib/agent-docs";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
 const base = await getDynamicAppBaseUrl();
 return { title: "AI Badge API 与 MCP 接入文档", description: "无需登录读取公开 Agent 工具、获取 Skill 正文，以及配置 AI Badge MCP。", alternates: { canonical: `${base}/docs`, types: { "text/markdown": `${base}/docs.md`, "application/vnd.oai.openapi+json": `${base}/openapi.json` } } };
}
export default async function Docs() {
 const base = await getDynamicAppBaseUrl();
 return <><Navbar /><main className="mx-auto max-w-4xl space-y-6 px-5 py-10">
  <h1 className="text-3xl font-bold">AI Badge API 与 MCP 接入文档</h1>
  <p className="text-slate-300">把公开名片交给 Agent，它可以读取用途与依赖、筛选工具，并获取实际正文。公开读取无需登录；编辑与授权仍由账号本人操作。</p>
  <nav aria-label="Agent 接入资源" className="flex flex-wrap gap-4 text-cyan-300">{[["/docs/first-call.md", "首次调用与完整示例"], ["/docs/mcp-tools.json", "MCP 参数与返回 Schema"], ["/docs/examples.json", "完整返回示例"], ["/docs.md", "Markdown 文档"], ["/openapi.json", "OpenAPI"], ["/.well-known/mcp.json", "MCP 配置"], ["/skill.md", "接入 Skill"], ["/api/v1/u/alexchen/agent.json", "试读示例"]].map(([href, label]) => <Link key={href} href={href} className="underline">{label}</Link>)}</nav>
  <section className="rounded-xl border border-slate-700 bg-slate-900 p-5"><h2 className="mb-3 text-lg font-semibold">从读取到使用</h2><ol className="list-decimal space-y-2 pl-5 text-sm text-slate-300"><li>给 Agent 公开名片链接，从中提取用户名。</li><li>读取工具清单，核对输入输出、运行环境与依赖。</li><li>获取正文或完整工具包，检查后按目标 Agent 的方式加载。</li></ol><p className="mt-4 text-sm text-amber-200">下载成功不等于运行验证。外部工具包由作者提供，本站不代为执行。</p></section>
  <section><h2 className="mb-3 text-lg font-semibold">API 和 MCP 完整说明</h2><pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-800 p-5 text-sm leading-7 text-slate-300">{agentDocs(base)}</pre></section>
 </main></>;
}
