"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Boxes, ChevronDown, Eye, EyeOff, Loader2, Plus, Trash2 } from "lucide-react";
import { CREATION_KINDS, MAX_CREATIONS, MAX_CREATION_CONTENT, newAiCreation, type AiCreation, type CreationKind } from "@/lib/ai-creations";
import { aiCreationsSchema } from "@/lib/ai-creations-input";

type Draft = AiCreation & { agentsText: string };
const draft = (item: AiCreation): Draft => ({ ...item, agentsText: item.agents.join(", ") });
const inputClass = "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400 disabled:opacity-60";

export function AiCreationsEditor({ initialItems, username, sectionVisible }: { initialItems: AiCreation[]; username: string; sectionVisible: boolean }) {
  const [items, setItems] = useState<Draft[]>(() => initialItems.map(draft));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (activeId) titleRef.current?.focus(); }, [activeId]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(next: Draft[]) { setItems(next); setDirty(true); setMessage(""); setError(""); }
  function patch(id: string, values: Partial<Draft>) { change(items.map(item => item.id === id ? { ...item, ...values } : item)); }
  function add(kind: CreationKind) {
    if (items.length >= MAX_CREATIONS) return;
    const item = draft(newAiCreation(kind));
    change([...items, item]); setActiveId(item.id);
  }
  function move(index: number, offset: number) {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    change(next);
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    const parsed = aiCreationsSchema.safeParse(items.map(({ agentsText, ...item }) => ({
      ...item, agents: agentsText.split(/[,，]/).map(value => value.trim()).filter(Boolean),
    })));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const index = Number(issue.path[0]);
      if (items[index]) setActiveId(items[index].id);
      setError(`${items[index] ? `第 ${index + 1} 件作品：` : ""}${issue.message}`);
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selfProfile: { creations: parsed.data } }) });
      if (!response.ok) throw new Error(response.status === 401 ? "登录已过期，请重新登录后保存。" : (await response.json()).error || "保存失败，请重试");
      setItems(parsed.data.map(draft)); setDirty(false);
      setMessage(sectionVisible ? "作品已保存，公开名片已更新。" : "作品已保存。作品分区当前隐藏，可在下方公开设置中开启。");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "网络连接失败，编辑内容已保留，请重试。"); }
    finally { setSaving(false); }
  }

  return (
    <form id="creations-editor" onSubmit={save} className="rounded-2xl border border-violet-400/25 bg-slate-900/60 p-5 sm:p-6">
      <fieldset disabled={saving} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white"><Boxes className="h-5 w-5 text-violet-300" /> 我构建的 Agent 工具</h2>
            <p className="mt-1 text-xs leading-6 text-slate-400">只收录 Agent 可加载或调用的 Skill、任务模板、配置包、可执行工作流和 MCP 工具。</p>
          </div>
          <button type="submit" disabled={!dirty || saving} className="inline-flex items-center gap-2 rounded-xl bg-violet-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-violet-300 disabled:opacity-50">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{saving ? "保存中…" : "保存作品"}</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("SKILL")} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-xs text-violet-200 hover:bg-violet-400/20 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /> 添加 Skill</button>
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("PROMPT")} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40">添加任务模板</button>
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("WORKFLOW")} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40">添加其他作品</button>
          <span className="text-[11px] text-slate-500">{items.length}/{MAX_CREATIONS} · {dirty ? "有未保存的更改" : "与公开名片同步"}</span>
        </div>
        {!sectionVisible && <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">整个作品分区当前隐藏。可在下方「显示我构建的 Agent 工具」开关中开启。</p>}
        {items.length === 0 && <div className="rounded-xl border border-dashed border-slate-700 px-5 py-8 text-center">
          <p className="text-sm font-medium text-slate-200">把你做好的小工具，变成名片的一部分</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">例如研究 Skill、Grok 任务模板或可导入工作流。请提供实际内容、输入输出与运行条件。</p>
        </div>}
        <div className="space-y-3">{items.map((item, index) => {
          const open = activeId === item.id;
          const prefix = `creation-${item.id}`;
          return <div key={item.id} className="rounded-xl border border-slate-700/70 bg-slate-950/50">
            <div className="flex flex-wrap items-center gap-1 p-3">
              <button type="button" onClick={() => setActiveId(open ? null : item.id)} aria-expanded={open} aria-controls={`${prefix}-fields`} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`} />
                <span className="min-w-0"><span className="block truncate text-sm font-medium text-white">{item.title || "未命名作品"}</span><span className="text-[11px] text-violet-300">{CREATION_KINDS[item.kind].label}</span></span>
              </button>
              <button type="button" aria-label={`${item.isPublic ? "隐藏" : "公开"}作品 ${index + 1}`} aria-pressed={item.isPublic} onClick={() => patch(item.id, { isPublic: !item.isPublic })} className="flex items-center gap-1 rounded p-2 text-xs text-slate-400 hover:bg-slate-800">{item.isPublic ? <Eye className="h-4 w-4 text-emerald-300" /> : <EyeOff className="h-4 w-4" />}<span>{item.isPublic ? "公开" : "隐藏"}</span></button>
              <button type="button" aria-label={`上移作品 ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-25"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label={`下移作品 ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, 1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-25"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" aria-label={`删除作品 ${index + 1}`} onClick={() => { if (window.confirm(`删除「${item.title || "未命名作品"}」？保存作品后生效。`)) change(items.filter(other => other.id !== item.id)); }} className="rounded p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            </div>
            {open && <button type="button" className="m-4 text-xs text-cyan-300" onClick={async()=>{setMessage("正在检查已保存版本…");try{const r=await fetch("/api/me/creations/check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});const j=await r.json();setMessage(r.ok?(j.status==="STATIC_CHECKED"?"静态检查通过，运行未实测。刷新公开名片可查看结果。":"静态检查未通过，请检查已保存的语法或公网链接。"):"检查失败，请先保存作品或稍后重试。");}catch{setMessage("检查暂不可用。");}}}>检查已保存的作品（不执行工具）</button>}
            {open && <div id={`${prefix}-fields`} className="grid gap-4 border-t border-slate-800 p-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs text-slate-400">作品名称<input ref={titleRef} value={item.title} onChange={e => patch(item.id, { title: e.target.value })} maxLength={80} placeholder="例如：每周 AI 研究助手" className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400">作品类型<select value={item.kind} onChange={e => patch(item.id, { kind: e.target.value as CreationKind })} className={inputClass}>{Object.entries(CREATION_KINDS).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}</select></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">解决什么问题<textarea value={item.description} onChange={e => patch(item.id, { description: e.target.value })} maxLength={280} rows={2} placeholder="说明适合谁、在什么场景下使用，以及能得到什么结果。" className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">适用 Agent / 平台<input value={item.agentsText} onChange={e => patch(item.id, { agentsText: e.target.value })} maxLength={330} placeholder="例如：Claude Code, Codex, Grok（用逗号分隔）" className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400">内容入口<select value={item.delivery} onChange={e => patch(item.id, { delivery: e.target.value as AiCreation["delivery"] })} className={inputClass}><option value="INLINE">本站完整正文 / 配置</option><option value="FILE">原始文件链接</option><option value="PACKAGE">完整工具包 / 源码仓库</option><option value="MCP_ENDPOINT">MCP 服务端点</option></select></label>
              <label className="space-y-1.5 text-xs text-slate-400">文件格式<select value={item.format} onChange={e => patch(item.id, { format: e.target.value as AiCreation["format"] })} className={inputClass}><option value="MARKDOWN">Markdown / SKILL.md</option><option value="TEXT">纯文本任务模板</option><option value="JSON">JSON 配置 / 工作流</option><option value="YAML">YAML 配置</option></select></label>
              {([
                ["trigger", "何时使用", "例如：用户需要核查一组研究材料时"],
                ["runtime", "运行环境 / 版本", "例如：支持 Agent Skills 的 Codex；或 n8n 及所需版本"],
                ["inputs", "需要的输入", "参数、文件或内容；无需输入请注明"],
                ["outputs", "预期输出", "运行后应产生的结果与格式"],
                ["dependencies", "依赖 / 权限要求", "工具、凭据名称或资源；不要填写密钥值"],
              ] as const).map(([key, label, placeholder]) => <label key={key} className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">{label}<textarea rows={2} maxLength={key === "trigger" || key === "runtime" ? 500 : 1000} value={item[key]} onChange={e => patch(item.id, { [key]: e.target.value })} placeholder={placeholder} className={inputClass} /></label>)}
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">原始文件 / 完整工具包 / MCP 地址<input type="url" value={item.url} onChange={e => patch(item.id, { url: e.target.value })} maxLength={2048} placeholder="https://…" className={inputClass} /><span className="block text-[11px] leading-5 text-slate-500">使用外部入口时填写；本站正文请留空。提供原始文件、完整仓库或实际服务端点，不填写教程与介绍页。</span></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">{item.kind === "SKILL" ? "Skill 执行步骤 / 完整 SKILL.md" : "可复制的模板 / 配置正文"}<textarea value={item.content} onChange={e => patch(item.id, { content: e.target.value })} maxLength={MAX_CREATION_CONTENT} rows={7} spellCheck={false} placeholder={item.kind === "SKILL" ? "填写执行步骤，下载时自动补充 Skill 名称与简介；也可直接粘贴带 YAML 头部的完整 SKILL.md。" : "粘贴别人可以复制到 Agent 中使用的提示词、角色配置或完整配置文件。"} className={`${inputClass} font-mono text-xs leading-6`} /><span className="block text-[11px] leading-5 text-slate-500">{item.content.length.toLocaleString()}/30,000 · 公开后 Agent 可直接获取，访客也可复制下载。{item.kind === "SKILL" ? "含脚本或附件时，请选择「完整工具包 / 源码仓库」并提供链接。" : ""}</span></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">Agent 加载 / 调用方法<textarea value={item.instructions} onChange={e => patch(item.id, { instructions: e.target.value })} maxLength={2000} rows={3} placeholder="给 Agent 的加载或调用指令；注明文件放置位置、参数与启动方式。" className={inputClass} /></label>
            </div>}
          </div>;
        })}</div>
        {error && <p role="alert" className="rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs text-red-200">{error}</p>}
        {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
          <p className="text-[11px] leading-5 text-slate-500">作品及适配情况由作者填写。添加、排序、隐藏和删除均在「保存作品」后生效。</p>
          <a href={`/u/${encodeURIComponent(username)}#creations`} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-300 hover:underline">查看公开名片 ↗</a>
        </div>
      </fieldset>
    </form>
  );
}
