import React from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandWordmark } from "@/components/BrandWordmark";
import { LoginActionPanel } from "@/components/LoginActionPanel";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { isProviderConfigured } from "@/lib/providers/oauth";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { isPublicPreview } from "@/lib/deployment-mode";
import { BRAND_NAME, BRAND_POSITIONING, BRAND_DESCRIPTION, BRAND_PROMISE } from "@/lib/brand";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const base = await getDynamicAppBaseUrl();
  const title = `${BRAND_NAME} — ${BRAND_POSITIONING}`;
  return {
    title, description: BRAND_DESCRIPTION,
    alternates: { canonical: base, types: { "text/markdown": `${base}/index.md` } },
    openGraph: { type: "website", title, description: BRAND_DESCRIPTION, siteName: BRAND_NAME, url: base, images: [{ url: `${base}/opengraph-image`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, images: [`${base}/opengraph-image`] },
  };
}
const levels = ["bg-slate-800", "bg-emerald-950", "bg-emerald-800", "bg-emerald-500", "bg-emerald-300"];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ oauth_missing?: string; oauth_error?: string }> }) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();
  const example = await loadPublicProfileByUsername("alexchen");
  const base = await getDynamicAppBaseUrl();
  return <div className="min-h-screen">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "SoftwareApplication", "@id": `${base}/#app`, name: BRAND_NAME, alternateName: "AI Badge", url: base,
      applicationCategory: "SocialNetworkingApplication", operatingSystem: "Web", description: BRAND_DESCRIPTION,
      keywords: "personal homepage, Agent-readable profiles, Agent Skills, MCP", sameAs: ["https://github.com/jamesxxx-ai/ai-badge"],
      featureList: ["Personal homepages", "Public activity and contributions", "Reusable Agent tools", "Self-reported services", "Read-only REST and MCP"],
    }).replace(/</g, "\\u003c") }} />
    <Navbar currentUser={currentUser ? { username: currentUser.username, displayName: currentUser.displayName } : null} isAdmin={isAdminUser(currentUser)} />
    <main className="mx-auto max-w-5xl px-5 sm:px-6">
      <section className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-14" aria-labelledby="home-title">
        <div>
          <p className="flex items-center gap-2.5 text-xs tracking-wide text-slate-400"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-300" />一个地址，认识完整的你</p>
          <h1 id="home-title" className="mt-7 text-[2.6rem] font-semibold leading-[1.25] tracking-tight text-white sm:text-5xl lg:text-[3.25rem]">你的个人主页，<br /><span className="text-emerald-200">为 Agent 时代<br />而生。</span></h1>
          <p className="mt-7 text-lg leading-8 text-slate-200">{BRAND_PROMISE}</p>
          <p className="mt-3 max-w-md text-sm leading-7 text-slate-400">你是谁、在做什么、创造过什么、如何与你合作。把这些放在一个主页里，只分享你愿意公开的部分。</p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={currentUser ? "/dashboard" : "#login"} className="inline-flex min-h-12 items-center gap-4 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-100">{currentUser ? "编辑我的主页" : "创建我的主页"}<ArrowRight className="h-4 w-4" /></Link>
            <Link href="/u/alexchen" className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-300 hover:text-white">探索示例<ArrowUpRight className="h-4 w-4" /></Link>
          </div>
        </div>
        {example && <div className="min-w-0 rounded-2xl border border-slate-700/60 bg-[#101720] p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3 border-b border-slate-700/50 pb-5"><span className="font-mono text-xs text-slate-400">here / {example.user.username}</span><span className="text-[11px] text-amber-200/80">合成示例</span></div>
          <div className="mt-6 flex items-center gap-4"><img src={example.user.avatarUrl || "/icon.svg"} alt="" className="h-14 w-14 rounded-xl" /><div className="min-w-0"><h2 className="break-words text-lg font-semibold text-white">{example.user.displayName}</h2><p className="mt-1 text-xs text-slate-400">{example.selfReported.specialties.join(" / ")}</p></div></div>
          <p className="mt-5 text-sm leading-7 text-slate-300">{example.selfReported.bio}</p>
          <div className="mt-6 border-t border-slate-700/50 pt-5"><div className="flex items-center justify-between gap-2 text-xs"><span className="text-slate-300">持续在做的事</span><span className="text-slate-400">近 30 天活跃 {example.activity.activeDays30d} 天</span></div>
            <div aria-hidden="true" className="mt-4 flex gap-1 overflow-hidden">{example.activity.heatmap.weeks.slice(-28).map((week, i) => <div key={i} className="grid shrink-0 gap-1">{week.map((cell, j) => <span key={j} className={`h-2 w-2 rounded-[2px] ${levels[cell.combinedLevel] || levels[0]}`} />)}</div>)}</div>
            <p className="sr-only">示例活跃记录为合成数据，非真实用户活动。</p>
          </div>
          <div className="mt-6 border-t border-slate-700/50 pt-5"><p className="text-xs text-slate-400">创造的东西</p><div className="mt-3 space-y-3">{example.selfReported.creations.slice(0,2).map(item => <Link key={item.id} href={`/u/alexchen#creation-${item.id}`} className="flex items-center justify-between gap-3 text-sm text-slate-200 hover:text-emerald-200"><span className="truncate">{item.title}</span><ArrowUpRight className="h-3.5 w-3.5 shrink-0" /></Link>)}</div></div>
          <Link href="/u/alexchen" className="mt-6 flex min-h-11 items-center justify-between border-t border-slate-700/50 pt-4 text-xs text-slate-400 hover:text-white">走进这个主页<span aria-hidden="true">↗</span></Link>
        </div>}
      </section>

      <section className="border-t border-slate-800 py-14 sm:py-20" aria-labelledby="your-space">
        <p className="text-xs tracking-[0.15em] text-slate-500">A PLACE THAT IS YOURS</p>
        <h2 id="your-space" className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">你是谁，也包括你正在做的事。</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">{[
          ["01", "关于你", "介绍自己、连接账号、分享擅长的方向。用自己的方式，让别人认识你。", "overview"],
          ["02", "持续的足迹", "把活跃记录和开源贡献留在主页里，让每一次投入都有迹可循。", "activity"],
          ["03", "创造的东西", "展示你的项目、Skills 和工具。别人可以浏览，Agent 可以读取你公开的内容。", "creations"],
          ["04", "接下来的可能", "写清你提供的服务、档期和联系方式，让合适的合作更容易开始。", "services"],
        ].map(([n,title,description,anchor]) => <Link key={n} href={`/u/alexchen#${anchor}`} className="group flex gap-4 border-t border-slate-800 pt-5"><span className="pt-1 font-mono text-xs text-slate-500">{n}</span><div><h3 className="text-base font-medium text-slate-100">{title}<span aria-hidden="true" className="ml-2 text-slate-500 transition-colors group-hover:text-emerald-300">↗</span></h3><p className="mt-2 text-sm leading-7 text-slate-400">{description}</p></div></Link>)}</div>
      </section>

      <section className="grid gap-8 rounded-2xl border border-slate-800 bg-slate-900/40 p-6 sm:p-9 lg:grid-cols-2" aria-labelledby="agent-ready">
        <div><p className="text-xs text-emerald-300">一个主页，两种读取方式</p><h2 id="agent-ready" className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-white">给人，也给他们的 Agent。</h2><p className="mt-4 text-sm leading-7 text-slate-400">人可以浏览你的经历与作品；Agent 可以读取公开资料、了解工具的使用条件，并取得实际内容。你决定开放哪些信息。</p><Link href="/u/alexchen/agent.md" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-emerald-200 hover:text-white">让 Agent 试读示例<ArrowUpRight className="h-4 w-4" /></Link></div>
        <div className="flex flex-col justify-center border-t border-slate-800 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"><p className="text-sm font-medium text-slate-200">公开什么，由你决定。</p><p className="mt-2 text-sm leading-7 text-slate-400">账号核验、MCP 连接与个人自述分别标记。按需求搜索只包含主动开启发现的人。</p><nav aria-label="Agent 接入文档" className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-300"><Link href="/docs/api" className="underline underline-offset-4">API 文档</Link><Link href="/docs/mcp" className="underline underline-offset-4">MCP 接入</Link><Link href="/docs/first-call" className="underline underline-offset-4">首次调用</Link><Link href="/docs/people" className="underline underline-offset-4">发现与公开规则</Link></nav></div>
      </section>

      <section className="py-16 text-center sm:py-24" aria-labelledby="start-here">
        <p className="text-xs tracking-[0.15em] text-slate-500">START HERE</p><h2 id="start-here" className="mt-4 text-3xl font-semibold tracking-tight text-white">我在这里。</h2><p className="mt-3 text-sm leading-7 text-slate-400">从一句介绍开始，慢慢长成你的主页。</p>
        {currentUser ? <Link href="/dashboard" className="mt-7 inline-flex min-h-12 items-center gap-4 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100">编辑我的主页<ArrowRight className="h-4 w-4" /></Link> : <LoginActionPanel xConfigured={!isPublicPreview() && isProviderConfigured("x")} githubConfigured={!isPublicPreview() && isProviderConfigured("github")} oauthError={params.oauth_error} enableDevAuth={!isPublicPreview() && process.env.NODE_ENV !== "production" && process.env.ENABLE_DEV_AUTH === "true"} oauthMissingProvider={params.oauth_missing} />}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-6 border-t border-slate-800 py-8"><div><Link href="/" aria-label="Here 首页"><BrandWordmark /></Link><p className="mt-3 text-xs text-slate-500">{BRAND_POSITIONING}</p></div><div className="flex flex-wrap gap-5 text-xs text-slate-400"><Link href="/privacy" className="hover:text-white">隐私与安全</Link><Link href="/docs" className="hover:text-white">Agent 文档</Link><a href="https://github.com/jamesxxx-ai/ai-badge" className="hover:text-white">源代码 ↗</a></div></footer>
    </main>
  </div>;
}
