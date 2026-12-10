"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, RotateCcw, Share2 } from "lucide-react";
import { Navbar } from "./Navbar";
import { ProfilePortfolio } from "./ProfilePortfolio";
import type { PublicProfile } from "@/lib/profile-loader";

export function BadgePlayground({ initial }: { initial: PublicProfile }) {
  const [profile, setProfile] = useState(initial);
  const [message, setMessage] = useState("");
  const [showGithub, setShowGithub] = useState(true);
  const [showHf, setShowHf] = useState(true);
  const field = "mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400";
  const view: PublicProfile = { ...profile, github: showGithub ? profile.github : null, huggingFace: showHf ? profile.huggingFace : null };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setMessage("Preview link copied. Your edits are not included in the link.");
    } catch {
      setMessage(`Copy this link to share:${window.location.origin}`);
    }
  };
  return <div className="min-h-screen">
    <Navbar />
    <main className="wrap studio-main">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ArrowLeft size={14} />Back home</Link>
      <div className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">MAKE YOURSELF AT HOME</p><h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">Make yourself at home.</h1><p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">Edit the introduction and choose your tools to preview your page. Changes stay in this tab and reset on refresh.</p></div>
        <button onClick={share} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300"><Share2 size={16} />Share preview</button>
      </div>
      {message && <p role="status" className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <aside className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:sticky lg:top-20">
          <div><h2 className="text-lg font-semibold text-white">About you</h2><p className="mt-1 text-xs leading-5 text-slate-400">Preview edits are not uploaded or saved.</p></div>
          <label className="block text-xs text-slate-300">Display name<input className={field} maxLength={40} value={profile.user.displayName} onChange={e => setProfile({ ...profile, user: { ...profile.user, displayName: e.target.value } })} /></label>
          <label className="block text-xs text-slate-300">Short bio<textarea className={field} rows={4} maxLength={300} value={profile.selfReported.bio || ""} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, bio: e.target.value } })} /></label>
          <details className="preview-options"><summary className="cursor-pointer text-sm">More options</summary><div className="mt-5 space-y-5">          <label className="block text-xs text-slate-300">Location<input className={field} maxLength={40} value={profile.selfReported.city || ""} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, city: e.target.value } })} /></label>
          <label className="block text-xs text-slate-300">Current status<select className={field} value={profile.selfReported.currentStatus} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, currentStatus: e.target.value as PublicProfile["selfReported"]["currentStatus"] } })}><option value="OPEN_TO_GIGS">Open to collaboration</option><option value="HIRING">Hiring</option><option value="JOB_SEEKING">Open to opportunities</option><option value="HIDDEN">Hidden</option></select></label>
          <fieldset><legend className="mb-3 text-sm font-semibold text-white">Visible sections</legend><div className="space-y-3 text-xs text-slate-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={showGithub} onChange={e => setShowGithub(e.target.checked)} className="accent-emerald-400" />GitHub contributions</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={showHf} onChange={e => setShowHf(e.target.checked)} className="accent-emerald-400" />Hugging Face</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={profile.toolsWall.visible} onChange={e => setProfile({ ...profile, toolsWall: { ...profile.toolsWall, visible: e.target.checked } })} className="accent-emerald-400" />AI toolkit</label>
          </div></fieldset>
          <fieldset><legend className="mb-3 text-sm font-semibold text-white">Choose AI tools</legend><div className="flex flex-wrap gap-2">{profile.toolsWall.catalog.map(tool => {
            const selected = profile.toolsWall.lights.some(t => t.slug === tool.slug);
            return <button type="button" key={tool.slug} aria-pressed={selected} onClick={() => setProfile({ ...profile, toolsWall: { ...profile.toolsWall, lights: selected ? profile.toolsWall.lights.filter(t => t.slug !== tool.slug) : [...profile.toolsWall.lights, { id: `try-${tool.slug}`, toolId: tool.id, slug: tool.slug, name: tool.name, iconKey: tool.iconKey, officialUrl: tool.officialUrl, tier: "SELF_REPORTED", isPublic: true, firstLitAt: initial.user.createdAt, lastVerifiedAt: null, clientName: null, clientVersion: null, matchedExpectedClient: false, needsReview: false, reviewStatus: "NONE" }] } })} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs transition ${selected ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-slate-700 text-slate-400 hover:text-white"}`}>{selected && <Check size={12} />}{tool.name}</button>;
          })}</div><p className="mt-3 text-xs leading-5 text-slate-500">New tool selections are self-reported. Metrics and activity remain synthetic examples and do not recalculate with your edits.</p></fieldset>
</div></details>          <button onClick={() => { setProfile(initial); setShowGithub(true); setShowHf(true); setMessage("Reset to the example."); }} className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><RotateCcw size={14} />Reset example</button>
        </aside>
        <section className="min-w-0" aria-label="Your page, live"><div className="editor-card"><p className="eyebrow">LIVE PREVIEW / SYNTHETIC EXAMPLE</p><h2>{view.user.displayName || "Your name"}</h2><p className="body-copy whitespace-pre-wrap">{view.selfReported.bio || "Your story starts here."}</p><p className="mt-5 fine">{view.selfReported.city}</p><div className="mt-6 flex flex-wrap gap-2">{view.toolsWall.visible && view.toolsWall.lights.map(t=><span key={t.id} className="rounded-md bg-neutral-100 px-3 py-1 text-xs">{t.name}</span>)}</div><div className="mt-8"><Link className="btn black" href="/login">Create your real page ↗</Link></div></div><Link href="/u/alexchen" className="mt-6 inline-flex items-center gap-2 text-sm text-emerald-300">Open the full shareable example<ArrowUpRight size={16} /></Link></section>
      </div>
      <details className="mt-16"><summary className="cursor-pointer py-6 text-sm">Full preview &amp; evidence</summary><ProfilePortfolio data={view} appBaseUrl="" /></details>
    </main>
  </div>;
}
