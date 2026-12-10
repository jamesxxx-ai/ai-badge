"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Terminal } from "lucide-react";
import { DEFAULT_AI_TOOLS } from "@/lib/default-catalog";
import { ToolIcon } from "./ToolIcon";
import { createVerification, VerificationDialog, type VerificationData } from "./VerificationDialog";

export function VerificationWorkbench({ available, username, endpoint }: { available: boolean; username?: string; endpoint: string }) {
  const tools = DEFAULT_AI_TOOLS.filter(tool => tool.supportsMcp);
  const [slug, setSlug] = useState("codex");
  const selected = tools.find(tool => tool.slug === slug) || tools[0];
  const [challenge, setChallenge] = useState<VerificationData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState<string[]>([]);
  const guide = selected.mcpSetupGuideJson;
  const start = async () => {
    setBusy(true); setError("");
    try { setChallenge(await createVerification(selected.slug)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not generate a code right now. Please try again."); }
    finally { setBusy(false); }
  };
  return <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
    <section className="rounded-3xl border border-slate-800 bg-slate-900/50 p-5 sm:p-7"><p className="mb-4 text-sm font-semibold text-slate-200">Choose the AI tool to connect</p>
      <div role="group" aria-label="Choose AI tools" className="grid grid-cols-2 gap-3">{tools.map(tool => <button key={tool.slug} type="button" aria-pressed={tool.slug === selected.slug} onClick={() => { setSlug(tool.slug); setError(""); }} className={`flex min-w-0 items-center gap-3 rounded-2xl border p-4 text-left transition ${tool.slug === selected.slug ? "border-emerald-400/70 bg-emerald-500/10" : "border-slate-800 bg-slate-950/60 hover:border-slate-600"}`}><ToolIcon iconKey={tool.iconKey} className="h-8 w-8 shrink-0"/><span className="min-w-0"><span className="block text-sm font-semibold text-white">{tool.name}</span><span className="mt-1 block text-[11px] text-slate-400">{completed.includes(tool.slug) ? "Connected this session" : tool.category}</span></span>{completed.includes(tool.slug) && <CheckCircle2 size={16} className="ml-auto shrink-0 text-emerald-300"/>}</button>)}</div>
      <div className="mt-6 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-xs leading-6 text-slate-300"><ShieldCheck className="mb-2 h-5 w-5 text-cyan-300"/>MCP connections and self-reported use are shown separately. Clients report their own names. A badge records a connection and code call, not official identity, a subscription, or proficiency.</div>
    </section>
    <section className="flex flex-col rounded-3xl border border-slate-800 bg-slate-900/50 p-5 sm:p-7"><p className="text-xs font-semibold tracking-widest text-emerald-300">Connect → Verify → Show</p><h2 className="mt-3 text-2xl font-bold text-white">Let {selected.name} connect to your page</h2>
      <ol className="my-6 space-y-5 text-sm"><li><span className="mr-3 text-emerald-400">01</span><strong className="text-white">Connect the MCP server</strong><p className="ml-8 mt-1 text-xs leading-6 text-slate-400">Add Here to your tool using the URL below.</p></li><li><span className="mr-3 text-emerald-400">02</span><strong className="text-white">Generate a one-time code</strong><p className="ml-8 mt-1 text-xs leading-6 text-slate-400">Sign in to generate a code valid for 10 minutes. A new code invalidates the previous one.</p></li><li><span className="mr-3 text-emerald-400">03</span><strong className="text-white">Send the instruction and wait for confirmation</strong><p className="ml-8 mt-1 text-xs leading-6 text-slate-400">Send the verification instruction to your tool. The result shows its client name and verification time.</p></li></ol>
      <div className="rounded-xl bg-slate-950 p-4"><p className="mb-2 inline-flex items-center gap-2 text-xs text-slate-400"><Terminal size={14}/>MCP server URL{!available && " · Available after launch"}</p><code className="block break-all text-xs leading-6 text-emerald-300">{endpoint}</code></div>
      <details className="my-4 text-xs text-slate-400"><summary className="cursor-pointer py-2">View {selected.name} setup instructions</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-slate-950 p-4 leading-6">{(guide.cliCommand || guide.configSnippet || endpoint).replaceAll("{{MCP_URL}}", endpoint)}</pre>{guide.steps.map((step, i) => <p key={i} className="mt-2 leading-6">{step.replaceAll("{{MCP_URL}}", endpoint)}</p>)}</details>
      <div className="mt-auto pt-2">{!available ? <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs leading-6 text-amber-200">Online verification is not enabled here. You can explore setup instructions now, then generate a code when real verification becomes available.</div> : !username ? <Link href="/#login" className="flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950">Sign in to verify a tool <ArrowRight size={16}/></Link> : <button type="button" disabled={busy} onClick={start} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? "Generating…" : `Verify ${selected.name}`} <ArrowRight size={16}/></button>}{error && <p role="alert" className="mt-3 text-xs leading-6 text-red-300">{error}</p>}</div>
    </section>
    {challenge && <VerificationDialog key={challenge.id} initial={challenge} username={username} onClose={() => setChallenge(null)} onVerified={() => setCompleted(items => [...new Set([...items, challenge.tool.slug])])}/>}
  </div>;
}
