"use client";

import { useState } from "react";
import { Bot, Boxes, Check, Copy, Download, ExternalLink, FileText, Sparkles, Terminal, Workflow } from "lucide-react";
import { CREATION_KINDS, creationExport, type AiCreation } from "@/lib/ai-creations";

import type { CreationEvidence, CreationEvidenceMap } from "@/lib/creation-evidence";

const icons = { SKILL: Sparkles, PROMPT: FileText, AGENT: Bot, WORKFLOW: Workflow, MCP: Terminal };

function CreationCard({ item, manifestUrl, evidence, portfolio = false }: { item: AiCreation; manifestUrl?: string; evidence?: CreationEvidence; portfolio?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const Icon = icons[item.kind];
  const hasContent = item.delivery === "INLINE" && Boolean(item.content.trim());

  async function copy() {
    try {
      await navigator.clipboard.writeText(creationExport(item).text);
      setError(""); setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { setError("复制失败，请展开正文后手动选择复制。"); }
  }

  function download() {
    const exported = creationExport(item);
    const url = URL.createObjectURL(new Blob([exported.text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = exported.filename;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <article id={`creation-${item.id}`} className={`flex min-w-0 scroll-mt-36 flex-col rounded-xl border border-slate-700/70 ${portfolio ? "bg-slate-900/60 p-5 sm:p-6" : "bg-slate-950/70 p-4"}`}>
      <div className="flex items-start gap-3">
        <span className="rounded-xl border border-violet-400/20 bg-violet-400/10 p-2.5 text-violet-300"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <span className="text-[11px] font-medium text-violet-300">{CREATION_KINDS[item.kind].label}</span>
          <h3 className={`mt-1 break-words font-semibold text-white ${portfolio ? "text-base" : "text-sm"}`}>{item.title}</h3>
        </div>
      </div>
      {evidence?.staticCheck && <p className="mt-3 text-xs text-cyan-300">{evidence.staticCheck.status === "STATIC_CHECKED" ? "已静态检查 · 运行未实测" : evidence.staticCheck.status === "FAILED" ? "静态检查未通过" : evidence.staticCheck.status === "EXPIRED" ? "静态检查已过期" : "静态检查待执行"} · {evidence.staticCheck.checkedAt.slice(0,10)}</p>}
      {evidence?.usage && <p className="mt-2 text-xs text-slate-400">近 30 天匿名读取 {evidence.usage.readerDays30d} 次（按读者与日期去重，非认证 Agent）</p>}
      <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-slate-300">{item.description}</p>
      {item.agents.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="作者填写的适用 Agent">
        {item.agents.map(agent => <span key={agent} className="max-w-full break-words rounded-md border border-slate-700 bg-slate-800/60 px-2 py-1 text-[10px] text-slate-300">{agent}</span>)}
      </div>}
      {portfolio && <dl className="mt-5 grid gap-3 border-y border-slate-800 py-4 text-xs leading-6">{[["输入", item.inputs], ["输出", item.outputs]].map(([label,value]) => <div key={label} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3"><dt className="text-slate-500">{label}</dt><dd className="whitespace-pre-wrap break-words text-slate-300">{value || "作者未填写"}</dd></div>)}</dl>}
      {item.instructions && <details className="mt-3 text-xs text-slate-400">
        <summary className={`cursor-pointer hover:text-white ${portfolio ? "py-2" : "py-1"}`}>Agent 使用条件</summary>
        <dl className="mt-2 space-y-2 whitespace-pre-wrap break-words leading-6">{[["何时使用", item.trigger], ["运行环境", item.runtime], ...(!portfolio ? [["输入", item.inputs], ["输出", item.outputs]] : []), ["依赖", item.dependencies], ["加载 / 调用", item.instructions]].map(([label, value]) => <div key={label}><dt className="text-slate-300">{label}</dt><dd>{value}</dd></div>)}</dl>
      </details>}
      {hasContent && <details className="mt-2 text-xs text-slate-400">
        <summary className={`cursor-pointer hover:text-white ${portfolio ? "py-2" : "py-1"}`}>查看正文</summary>
        <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-300">{creationExport(item).text}</pre>
        {item.kind === "SKILL" && <p className="mt-2 break-words leading-5">保存为 SKILL.md，放入与文件内 name 同名的技能目录，再按目标 Agent 的方式导入。此入口仅包含正文。</p>}
      </details>}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {manifestUrl && <a href={`${manifestUrl}?tool=${item.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 px-3 py-2 text-xs text-violet-200">Agent 读取入口 ↗</a>}
        {item.delivery !== "INLINE" && item.url && <a href={item.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex items-center gap-1.5 rounded-lg bg-violet-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-violet-300">
          <ExternalLink className="h-3.5 w-3.5" /> 打开 / 使用
        </a>}
        {hasContent && <>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "已复制" : "复制内容"}
          </button>
          <button type="button" onClick={download} aria-label={`下载 ${item.title}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"><Download className="h-3.5 w-3.5" /> 下载{item.kind === "SKILL" ? " Skill" : "正文"}</button>
        </>}
      </div>
      <span className="sr-only" aria-live="polite">{copied ? "内容已复制" : ""}</span>
      {error && <p role="alert" className="mt-2 text-xs text-amber-300">{error}</p>}
    </article>
  );
}

export function AiCreationsSection({ items, isDemo = false, manifestUrl, evidence = {}, layout = "card" }: { items: AiCreation[]; isDemo?: boolean; manifestUrl?: string; evidence?: CreationEvidenceMap; layout?: "card" | "portfolio" }) {
  if (!items.length) return null;
  const portfolio = layout === "portfolio";
  return (
    <section id="creations" className={portfolio ? "scroll-mt-36" : "rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-950/25 via-slate-900/70 to-slate-900/70 p-5 sm:p-6"}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={`flex items-center gap-2 font-semibold text-white ${portfolio ? "text-xl" : "text-base"}`}>{!portfolio && <Boxes className="h-5 w-5 text-violet-300" />}我构建的 Agent 工具 <span className="text-sm font-normal text-slate-500">{items.length}</span></h2>
          <p className="mt-1.5 text-xs leading-5 text-slate-400">把名片链接交给 Agent，让它读取用途、运行条件与实际内容。</p>
          {manifestUrl && <div className="mt-2 flex flex-wrap gap-3 text-xs text-cyan-300"><a href={manifestUrl}>全部工具 JSON ↗</a><a href="/docs">Agent 接入说明 ↗</a></div>}
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-[11px] text-slate-400">{isDemo ? "合成示例" : "作者提供 · 运行未实测"}</span>
      </div>
      <div className={`grid gap-4 sm:grid-cols-2 ${portfolio ? "items-stretch" : "items-start"}`}>{items.map(item => <CreationCard key={item.id} item={item} manifestUrl={manifestUrl} evidence={evidence[item.id]} portfolio={portfolio} />)}</div>
    </section>
  );
}
