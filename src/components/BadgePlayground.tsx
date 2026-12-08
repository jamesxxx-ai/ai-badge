"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, RotateCcw, Share2 } from "lucide-react";
import { Navbar } from "./Navbar";
import { ProfileShowcaseCard } from "./ProfileShowcaseCard";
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
      setMessage("已复制体验网站链接，可以发给朋友。试填内容不会包含在链接中。");
    } catch {
      setMessage(`复制此链接分享给朋友：${window.location.origin}`);
    }
  };
  return <div className="min-h-screen">
    <Navbar />
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ArrowLeft size={14} />返回首页</Link>
      <div className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">MAKE YOURSELF AT HOME</p><h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">试着创建，你的个人主页。</h1><p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">修改介绍、选择工具，实时看看展示效果。试填仅在当前页面生效，刷新后重置。</p></div>
        <button onClick={share} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300"><Share2 size={16} />分享给朋友</button>
      </div>
      {message && <p role="status" className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:sticky lg:top-20">
          <div><h2 className="text-lg font-semibold text-white">关于你</h2><p className="mt-1 text-xs leading-5 text-slate-400">试填资料不会上传或保存。</p></div>
          <label className="block text-xs text-slate-300">昵称<input className={field} maxLength={40} value={profile.user.displayName} onChange={e => setProfile({ ...profile, user: { ...profile.user, displayName: e.target.value } })} /></label>
          <label className="block text-xs text-slate-300">一句话介绍<textarea className={field} rows={4} maxLength={300} value={profile.selfReported.bio || ""} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, bio: e.target.value } })} /></label>
          <label className="block text-xs text-slate-300">城市<input className={field} maxLength={40} value={profile.selfReported.city || ""} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, city: e.target.value } })} /></label>
          <label className="block text-xs text-slate-300">当前状态<select className={field} value={profile.selfReported.currentStatus} onChange={e => setProfile({ ...profile, selfReported: { ...profile.selfReported, currentStatus: e.target.value as PublicProfile["selfReported"]["currentStatus"] } })}><option value="OPEN_TO_GIGS">开放合作</option><option value="HIRING">正在招聘</option><option value="JOB_SEEKING">寻找机会</option><option value="HIDDEN">不展示</option></select></label>
          <fieldset><legend className="mb-3 text-sm font-semibold text-white">展示模块</legend><div className="space-y-3 text-xs text-slate-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={showGithub} onChange={e => setShowGithub(e.target.checked)} className="accent-emerald-400" />GitHub 贡献</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={showHf} onChange={e => setShowHf(e.target.checked)} className="accent-emerald-400" />Hugging Face</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={profile.toolsWall.visible} onChange={e => setProfile({ ...profile, toolsWall: { ...profile.toolsWall, visible: e.target.checked } })} className="accent-emerald-400" />AI 工具箱</label>
          </div></fieldset>
          <fieldset><legend className="mb-3 text-sm font-semibold text-white">选择 AI 工具</legend><div className="flex flex-wrap gap-2">{profile.toolsWall.catalog.map(tool => {
            const selected = profile.toolsWall.lights.some(t => t.slug === tool.slug);
            return <button type="button" key={tool.slug} aria-pressed={selected} onClick={() => setProfile({ ...profile, toolsWall: { ...profile.toolsWall, lights: selected ? profile.toolsWall.lights.filter(t => t.slug !== tool.slug) : [...profile.toolsWall.lights, { id: `try-${tool.slug}`, toolId: tool.id, slug: tool.slug, name: tool.name, iconKey: tool.iconKey, officialUrl: tool.officialUrl, tier: "SELF_REPORTED", isPublic: true, firstLitAt: initial.user.createdAt, lastVerifiedAt: null, clientName: null, clientVersion: null, matchedExpectedClient: false, needsReview: false, reviewStatus: "NONE" }] } })} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs transition ${selected ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-slate-700 text-slate-400 hover:text-white"}`}>{selected && <Check size={12} />}{tool.name}</button>;
          })}</div><p className="mt-3 text-xs leading-5 text-slate-500">新选择的工具标记为「自述」。数字与热力图保留示例值，不随试填重新计算。</p></fieldset>
          <button onClick={() => { setProfile(initial); setShowGithub(true); setShowHf(true); setMessage("已重置为示例。"); }} className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><RotateCcw size={14} />重置示例</button>
        </aside>
        <section className="min-w-0" aria-label="名片实时预览"><ProfileShowcaseCard data={view} isPreviewBanner /><Link href="/u/alexchen" className="mt-6 inline-flex items-center gap-2 text-sm text-emerald-300">打开可分享的完整示例<ArrowUpRight size={16} /></Link></section>
      </div>
    </main>
  </div>;
}
