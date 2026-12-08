"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy, MapPin, Share2 } from "lucide-react";
import type { PublicProfile } from "@/lib/profile-loader";
import { summarizeVerification } from "@/lib/verification-summary";
import { currencyScale } from "@/lib/services-input";
import { DemoProvenanceContext, ProvenanceBadge } from "./ProvenanceBadge";
import { AiCreationsSection } from "./AiCreationsSection";
import { ServicesSection } from "./ServicesSection";
import { ProfileShowcaseCard } from "./ProfileShowcaseCard";
import { ActivityHeatmapSection } from "./ActivityHeatmap";

const statuses: Record<string, string> = { HIRING: "正在招聘 AI 人才", OPEN_TO_GIGS: "开放 AI 顾问 / 接活合作", JOB_SEEKING: "正在寻找 AI 相关机会" };
const units = { FIXED: "固定价", HOURLY: "小时", PER_TASK: "任务", PER_PROJECT: "项目" };
const availability = { AVAILABLE: "可接单", LIMITED: "档期有限", UNAVAILABLE: "暂不接单" };

/** A public-page layout only. All sections remain in the server-rendered HTML. */
export function ProfilePortfolio({ data, appBaseUrl }: { data: PublicProfile; appBaseUrl: string }) {
  const isDemo = data.user.id === "public-demo";
  const evidence = summarizeVerification(data);
  const [copied, setCopied] = useState<"profile" | "agent" | null>(null);
  const [copyError, setCopyError] = useState("");
  const [active, setActive] = useState("overview");
  const username = encodeURIComponent(data.user.username);
  const profileUrl = `${appBaseUrl.replace(/\/$/, "")}/u/${username}`;
  const manifestUrl = `/api/v1/u/${username}/agent.json`;
  const agentPath = `/u/${username}/agent.md`;
  const firstService = data.services.find(s => s.availability !== "UNAVAILABLE") ?? data.services[0];
  const hasActivity = data.activity.visibleScore || data.activity.visibleHeatmap;
  const hasEvidence = data.toolsWall.visible || Boolean(data.github || data.huggingFace || data.socials.length || data.selfReported.productLinks.length || data.selfReported.hackathonAwards.length);
  const readerDays = Object.values(data.creationEvidence).reduce((n, e) => n + (e.usage?.readerDays30d || 0), 0);
  const nav = [
    { id: "overview", label: "概览" },
    ...(hasActivity ? [{ id: "activity", label: "活跃记录" }] : []),
    { id: "creations", label: "Agent 工具", count: data.selfReported.creations.length },
    ...(data.services.length ? [{ id: "services", label: "服务与报价", count: data.services.length }] : []),
    ...(hasEvidence ? [{ id: "evidence", label: "验证与贡献" }] : []),
  ];

  useEffect(() => {
    const update = () => {
      const ids = ["overview", "activity", "creations", "services", "evidence"];
      const reached = ids.filter(id => { const el = document.getElementById(id); return el && el.getBoundingClientRect().top <= 150; });
      setActive(reached.at(-1) ?? "overview");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => { if (!copied) return; const timer = setTimeout(() => setCopied(null), 2000); return () => clearTimeout(timer); }, [copied]);

  async function copy(kind: "profile" | "agent") {
    try {
      await navigator.clipboard.writeText(kind === "profile" ? profileUrl : `${appBaseUrl.replace(/\/$/, "")}${agentPath}`);
      setCopied(kind); setCopyError("");
    } catch { setCopyError("复制失败，请打开对应链接后从地址栏复制。"); }
  }

  return <DemoProvenanceContext.Provider value={isDemo}>
    <div className="profile-portfolio min-w-0">
      {isDemo && <p className="mb-8 border-l-2 border-amber-400/60 pl-3 text-xs leading-6 text-amber-200">合成示例 · 人物、作品、服务与验证记录均为演示数据，不接受真实委托。</p>}

      <section id="overview" aria-labelledby="profile-name" className="scroll-mt-32">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12">
          <div className="min-w-0">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <img src={data.user.avatarUrl || `https://api.dicebear.com/9.x/glass/svg?seed=${username}`} alt={data.user.displayName} className="h-20 w-20 shrink-0 rounded-2xl border border-slate-700 bg-slate-800 object-cover" />
              <div className="min-w-0">
                <p className="font-mono text-xs text-slate-400">@{data.user.username}</p>
                <h1 id="profile-name" className="mt-2 break-words text-3xl font-semibold tracking-tight text-white sm:text-4xl">{data.user.displayName}</h1>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
              {statuses[data.selfReported.currentStatus] && <span className="inline-flex flex-wrap items-center gap-2 text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{statuses[data.selfReported.currentStatus]}<ProvenanceBadge tier="SELF_REPORTED" source="用户个人状态设置" compact /></span>}
              {data.selfReported.city && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{data.selfReported.city}<ProvenanceBadge tier="SELF_REPORTED" source="用户自述所在城市" compact /></span>}
            </div>
            {data.selfReported.bio && <div className="mt-5"><p className="whitespace-pre-wrap break-words text-base leading-8 text-slate-200">{data.selfReported.bio}</p><div className="mt-1"><ProvenanceBadge tier="SELF_REPORTED" source="用户自述个人简介" updatedAt={data.selfReported.updatedAt} compact /></div></div>}
            {data.selfReported.specialties.length > 0 && <div className="mt-5 flex flex-wrap items-center gap-2">{data.selfReported.specialties.map(tag => <span key={tag} className="max-w-full break-words rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300">{tag}</span>)}<ProvenanceBadge tier="SELF_REPORTED" source="用户自述擅长方向" compact /></div>}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
              <a href={hasEvidence ? "#evidence" : "/docs/people"} className="py-1 hover:text-white">{isDemo ? "合成记录 · " : ""}<span className="text-slate-200">已验证 {evidence.verifiedCount} 项</span> · MCP 连接 {evidence.mcpConnections} 项 <ArrowDown className="ml-1 inline h-3 w-3" /></a>
              {data.visibility.showUsageStats && !isDemo && <span className="py-1">近 30 天匿名读取 {readerDays} 次（按天去重）</span>}
            </div>
          </div>

          <aside aria-label="名片读取与分享" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-sm font-semibold text-white">{data.visibility.allowAgentRead ? "把这张名片交给 Agent" : "分享这张名片"}</p>
            <p className="mt-2 text-xs leading-6 text-slate-400">{data.visibility.allowAgentRead ? "读取公开资料、服务与工具正文。" : "作者尚未开放 Agent 读取。"}</p>
            {data.visibility.allowAgentRead && <>
              <a href={agentPath} className="mt-4 flex min-h-11 items-center justify-between rounded-lg bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300">让 Agent 读取 <ArrowUpRight className="h-4 w-4" /></a>
              <button type="button" onClick={() => copy("agent")} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">{copied === "agent" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied === "agent" ? "已复制读取链接" : "复制 Agent 读取链接"}</button>
              <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-slate-400"><a href={manifestUrl} className="py-1 hover:text-cyan-300">工具 JSON</a><a href="/docs/mcp" className="py-1 hover:text-cyan-300">MCP 接入</a></div>
            </>}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-800 pt-3 text-xs text-slate-400">
              <button type="button" onClick={() => copy("profile")} className="inline-flex min-h-9 items-center gap-1.5 hover:text-white"><Share2 className="h-3.5 w-3.5" />{copied === "profile" ? "已复制名片" : "复制名片"}</button>
              <a href={`https://x.com/intent/tweet?text=${encodeURIComponent(isDemo ? "AI Badge 合成示例名片" : `${data.user.displayName} 的 AI Badge 个人名片`)}&url=${encodeURIComponent(profileUrl)}`} target="_blank" rel="noopener noreferrer" className="py-2 hover:text-white">分享到 X ↗</a>
              <a href={`/u/${username}/opengraph-image`} target="_blank" rel="noopener noreferrer" className="py-1 hover:text-white">分享图 ↗</a>
            </div>
            <span className="sr-only" role="status">{copied ? "链接已复制" : ""}</span>
            {copyError && <p role="alert" className="mt-2 text-xs text-amber-200">{copyError}</p>}
          </aside>
        </div>

        {firstService && <div className="mt-8 grid gap-5 rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" aria-label="合作信息">
          <div className="min-w-0"><p className="text-xs text-slate-400">合作信息{isDemo ? " · 合成示例，不接受委托" : " · 作者自述"}</p><a href={`#service-${firstService.id}`} className="mt-2 block break-words text-sm font-medium text-slate-200 hover:text-white">{firstService.title}</a>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-2"><p className="text-lg font-semibold text-white">{firstService.priceMinMinor === null ? "价格面议" : `${firstService.currency} ${(firstService.priceMinMinor / currencyScale(firstService.currency)).toLocaleString()}–${((firstService.priceMaxMinor ?? firstService.priceMinMinor) / currencyScale(firstService.currency)).toLocaleString()}`}<span className="ml-1 text-xs font-normal text-slate-400">{firstService.priceMinMinor === null ? "" : `/ ${units[firstService.pricingUnit]}`}</span></p><p className="text-xs text-slate-400">{firstService.deliveryDaysMin !== null ? `交付 ${firstService.deliveryDaysMin}–${firstService.deliveryDaysMax} 天 · ` : ""}{availability[firstService.availability]}</p></div>
          </div>
          <a href="#services" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500">查看 {data.services.length} 项服务 <ArrowDown className="h-3.5 w-3.5" /></a>
        </div>}
      </section>

      <nav aria-label="名片内容导航" className="sticky top-14 z-30 mb-8 mt-8 flex gap-6 overflow-x-auto border-b border-slate-800 bg-slate-950/95 backdrop-blur sm:gap-8">
        {nav.map(item => <a key={item.id} href={`#${item.id}`} onClick={() => setActive(item.id)} aria-current={active === item.id ? "location" : undefined} className={`flex min-h-14 shrink-0 items-center gap-2 border-b-2 px-1 text-sm transition-colors ${active === item.id ? "border-emerald-400 text-white" : "border-transparent text-slate-400 hover:text-white"}`}>{item.label}{"count" in item && <span className="text-xs text-slate-500">{item.count}</span>}</a>)}
      </nav>

      <div className="space-y-12">
        {hasActivity && <section id="activity" className="scroll-mt-36" aria-label="活跃记录"><h2 className="mb-6 text-xl font-semibold text-white">活跃记录</h2><ActivityHeatmapSection visibleScore={data.activity.visibleScore} visibleHeatmap={data.activity.visibleHeatmap} scoreBreakdown={data.activity.scoreBreakdown} currentStreak={data.activity.currentStreak} activeDays30d={data.activity.activeDays30d} heatmap={data.activity.heatmap} /></section>}
        {data.selfReported.creations.length ? <AiCreationsSection layout="portfolio" items={data.selfReported.creations} isDemo={isDemo} evidence={data.creationEvidence} manifestUrl={data.visibility.allowAgentRead ? manifestUrl : undefined} /> : <section id="creations" className="scroll-mt-36 border-b border-slate-800 pb-8"><h2 className="text-xl font-semibold text-white">Agent 工具</h2><p className="mt-3 text-sm text-slate-400">暂无公开的 Agent 工具。</p></section>}
        <ServicesSection layout="portfolio" items={data.services} isDemo={isDemo} />
        {hasEvidence && <section id="evidence" className="scroll-mt-36" aria-labelledby="evidence-heading"><div className="mb-6 flex flex-wrap items-end justify-between gap-2"><h2 id="evidence-heading" className="text-xl font-semibold text-white">验证与贡献</h2><span className="text-xs text-slate-400">账号核验、MCP 连接与自述分别标记</span></div><ProfileShowcaseCard data={data} appBaseUrl={appBaseUrl} evidenceOnly /></section>}
      </div>
    </div>
  </DemoProvenanceContext.Provider>;
}
