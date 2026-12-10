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
      setError(`${items[index] ? `Creation ${index + 1} :` : ""}${issue.message}`);
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selfProfile: { creations: parsed.data } }) });
      if (!response.ok) throw new Error(response.status === 401 ? "Your session has expired. Sign in again to save." : (await response.json()).error || "Could not save. Please try again.");
      setItems(parsed.data.map(draft)); setDirty(false);
      setMessage(sectionVisible ? "Creations saved. Your public page is up to date." : "Creations saved. This section is hidden; enable it in visibility settings below.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Connection failed. Your edits are still here. Please try again."); }
    finally { setSaving(false); }
  }

  return (
    <form id="creations-editor" onSubmit={save} className="rounded-2xl border border-violet-400/25 bg-slate-900/60 p-5 sm:p-6">
      <fieldset disabled={saving} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white"><Boxes className="h-5 w-5 text-violet-300" /> Tools I built for agents</h2>
            <p className="mt-1 text-xs leading-6 text-slate-400">Share Skills, task templates, configuration packages, executable workflows, and MCP tools that agents can load or call.</p>
          </div>
          <button type="submit" disabled={!dirty || saving} className="inline-flex items-center gap-2 rounded-xl bg-violet-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-violet-300 disabled:opacity-50">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{saving ? "Saving…" : "Save creations"}</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("SKILL")} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-xs text-violet-200 hover:bg-violet-400/20 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /> Add a Skill</button>
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("PROMPT")} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40">Add a task template</button>
          <button type="button" disabled={items.length >= MAX_CREATIONS} onClick={() => add("WORKFLOW")} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40">Add another creation</button>
          <span className="text-[11px] text-slate-500">{items.length}/{MAX_CREATIONS} · {dirty ? "Unsaved changes" : "Synced with your public page"}</span>
        </div>
        {!sectionVisible && <p className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">This section is hidden. Enable “Show my agent creations” in visibility settings below.</p>}
        {items.length === 0 && <div className="rounded-xl border border-dashed border-slate-700 px-5 py-8 text-center">
          <p className="text-sm font-medium text-slate-200">Make what you build part of your page</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">Share a research Skill, Grok task template, or importable workflow. Include its content, inputs, outputs, and requirements.</p>
        </div>}
        <div className="space-y-3">{items.map((item, index) => {
          const open = activeId === item.id;
          const prefix = `creation-${item.id}`;
          return <div key={item.id} className="rounded-xl border border-slate-700/70 bg-slate-950/50">
            <div className="flex flex-wrap items-center gap-1 p-3">
              <button type="button" onClick={() => setActiveId(open ? null : item.id)} aria-expanded={open} aria-controls={`${prefix}-fields`} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`} />
                <span className="min-w-0"><span className="block truncate text-sm font-medium text-white">{item.title || "Untitled creation"}</span><span className="text-[11px] text-violet-300">{CREATION_KINDS[item.kind].label}</span></span>
              </button>
              <button type="button" aria-label={`${item.isPublic ? "Hidden" : "Public"}Creations ${index + 1}`} aria-pressed={item.isPublic} onClick={() => patch(item.id, { isPublic: !item.isPublic })} className="flex items-center gap-1 rounded p-2 text-xs text-slate-400 hover:bg-slate-800">{item.isPublic ? <Eye className="h-4 w-4 text-emerald-300" /> : <EyeOff className="h-4 w-4" />}<span>{item.isPublic ? "Public" : "Hidden"}</span></button>
              <button type="button" aria-label={`Move up ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-25"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label={`Move down ${index + 1}`} disabled={index === items.length - 1} onClick={() => move(index, 1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-25"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" aria-label={`Delete creation ${index + 1}`} onClick={() => { if (window.confirm(`Delete “${item.title || "Untitled creation"}”? This takes effect when you save.`)) change(items.filter(other => other.id !== item.id)); }} className="rounded p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            </div>
            {open && <button type="button" className="m-4 text-xs text-cyan-300" onClick={async()=>{setMessage("Checking the saved version…");try{const r=await fetch("/api/me/creations/check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});const j=await r.json();setMessage(r.ok?(j.status==="STATIC_CHECKED"?"Static checks passed. Runtime behavior has not been tested. Refresh your public page to see the result.":"Static checks failed. Check the saved syntax or public URL."):"Check failed. Save the creation first, or try again later.");}catch{setMessage("Checks are temporarily unavailable.");}}}>Check saved creation (does not execute it)</button>}
            {open && <div id={`${prefix}-fields`} className="grid gap-4 border-t border-slate-800 p-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs text-slate-400">Creation name<input ref={titleRef} value={item.title} onChange={e => patch(item.id, { title: e.target.value })} maxLength={80} placeholder="e.g. Weekly AI research assistant" className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400">Creation type<select value={item.kind} onChange={e => patch(item.id, { kind: e.target.value as CreationKind })} className={inputClass}>{Object.entries(CREATION_KINDS).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}</select></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">What does it do?<textarea value={item.description} onChange={e => patch(item.id, { description: e.target.value })} maxLength={280} rows={2} placeholder="Describe who it is for, when to use it, and what it produces." className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">Compatible agents / platforms<input value={item.agentsText} onChange={e => patch(item.id, { agentsText: e.target.value })} maxLength={330} placeholder="e.g. Claude Code, Codex, Grok (comma-separated)" className={inputClass} /></label>
              <label className="space-y-1.5 text-xs text-slate-400">Content source<select value={item.delivery} onChange={e => patch(item.id, { delivery: e.target.value as AiCreation["delivery"] })} className={inputClass}><option value="INLINE">Full content / configuration hosted here</option><option value="FILE">Raw file URL</option><option value="PACKAGE">Complete package / source repository</option><option value="MCP_ENDPOINT">MCP server endpoint</option></select></label>
              <label className="space-y-1.5 text-xs text-slate-400">File format<select value={item.format} onChange={e => patch(item.id, { format: e.target.value as AiCreation["format"] })} className={inputClass}><option value="MARKDOWN">Markdown / SKILL.md</option><option value="TEXT">Plain-text task template</option><option value="JSON">JSON configuration / workflow</option><option value="YAML">YAML configuration</option></select></label>
              {([
                ["trigger", "When to use it", "e.g. When a user needs to verify a set of research materials"],
                ["runtime", "Runtime / version", "e.g. Codex with Agent Skills support, or n8n and its required version"],
                ["inputs", "Required inputs", "Parameters, files, or content. Specify if none are needed."],
                ["outputs", "Expected outputs", "The results and format the tool should produce"],
                ["dependencies", "Dependencies / permissions", "Tools, credential names, or resources. Never enter secret values."],
              ] as const).map(([key, label, placeholder]) => <label key={key} className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">{label}<textarea rows={2} maxLength={key === "trigger" || key === "runtime" ? 500 : 1000} value={item[key]} onChange={e => patch(item.id, { [key]: e.target.value })} placeholder={placeholder} className={inputClass} /></label>)}
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">Raw file / complete package / MCP URL<input type="url" value={item.url} onChange={e => patch(item.id, { url: e.target.value })} maxLength={2048} placeholder="https://…" className={inputClass} /><span className="block text-[11px] leading-5 text-slate-500">For external content only; leave blank for content hosted here. Link to a raw file, complete repository, or live endpoint, rather than a tutorial.</span></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">{item.kind === "SKILL" ? "Skill instructions / complete SKILL.md" : "Copyable template / configuration"}<textarea value={item.content} onChange={e => patch(item.id, { content: e.target.value })} maxLength={MAX_CREATION_CONTENT} rows={7} spellCheck={false} placeholder={item.kind === "SKILL" ? "Enter the steps; the download adds a Skill name and description. You can also paste a complete SKILL.md with YAML frontmatter." : "Paste the prompt, role configuration, or complete configuration file that others can use in their agent."} className={`${inputClass} font-mono text-xs leading-6`} /><span className="block text-[11px] leading-5 text-slate-500">{item.content.length.toLocaleString()}/30,000 · Public content can be fetched by agents, copied, or downloaded.{item.kind === "SKILL" ? "For scripts or attachments, select “Complete package / source repository” and provide a URL." : ""}</span></label>
              <label className="space-y-1.5 text-xs text-slate-400 sm:col-span-2">How an agent loads / calls it<textarea value={item.instructions} onChange={e => patch(item.id, { instructions: e.target.value })} maxLength={2000} rows={3} placeholder="Include the file location, parameters, and startup instructions." className={inputClass} /></label>
            </div>}
          </div>;
        })}</div>
        {error && <p role="alert" className="rounded-lg border border-red-400/25 bg-red-400/5 p-3 text-xs text-red-200">{error}</p>}
        {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
          <p className="text-[11px] leading-5 text-slate-500">Content and compatibility are author-declared. Additions, reordering, visibility changes, and deletions take effect when you save.</p>
          <a href={`/u/${encodeURIComponent(username)}#creations`} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-300 hover:underline">View public page ↗</a>
        </div>
      </fieldset>
    </form>
  );
}
