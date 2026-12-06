import { CopyShareLink } from "@/components/CopyShareLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { loadScoreProfile } from "@/lib/search-index";
import { computeDiscoverability } from "@/lib/discoverability";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { summarizeVerification } from "@/lib/verification-summary";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{username:string}>}) {
  const {username}=await params,p=await loadScoreProfile(username);
  if(!p) return {title:'分数卡不可用 — AI Badge',robots:{index:false,follow:false}};
  const base=await getDynamicAppBaseUrl(),url=`${base}/u/${encodeURIComponent(username)}/score`;
  return {title:`${p.user.displayName} · Agent 可发现度 — AI Badge`,description:'自愿公开的信息完整度，不是专业能力或信誉评级。',alternates:{canonical:url},openGraph:{url,images:[{url:`${url}/opengraph-image`,width:1200,height:630}]},twitter:{card:'summary_large_image' as const}};
}
export default async function Score({params}:{params:Promise<{username:string}>}) {
  const {username}=await params,p=await loadScoreProfile(username);if(!p)notFound();
  const score=computeDiscoverability(p),verification=summarizeVerification(p),base=await getDynamicAppBaseUrl();
  return <><Navbar/><main className="mx-auto max-w-3xl space-y-6 px-5 py-12">
    <h1 className="text-3xl font-bold">{p.user.displayName} · Agent 可发现度</h1>
    {p.user.id==='public-demo'&&<p className="text-amber-200">合成示例，不是真实个人的评分。</p>}
    <p className="text-6xl font-extrabold text-cyan-300">{score.score}<span className="text-2xl text-slate-500"> / 100</span></p>
    <p>已验证 {verification.verifiedCount} 项 · MCP 连接 {verification.mcpConnections} 项</p>
    <p className="text-sm leading-7 text-slate-400">{score.note} 当前按公开字段实时计算；与 AI 活跃度、Ora 网站评分不同。关闭「可被发现」「Agent 读取」或分数公开开关后，本页停止提供内容；外部平台已缓存的预览无法由本站撤回。</p>
    <div className="space-y-4">{score.breakdown.map(d=><section key={d.dimension}><h2>{d.dimension} {d.score}/{d.max}</h2><div role="progressbar" aria-label={d.dimension} aria-valuenow={d.score} aria-valuemin={0} aria-valuemax={d.max} className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400" style={{width:`${100*d.score/d.max}%`}}/></div></section>)}</div>
    <CopyShareLink url={`${base}/u/${encodeURIComponent(username)}/score`}/>
    <section><h2 className="text-xl font-semibold">可选完善项</h2><p className="my-2 text-sm text-slate-400">仅在你愿意公开时填写，不必追求满分。</p><ul className="list-disc space-y-2 pl-5">{score.nextSteps.map(s=><li key={s.action}>{s.action}：+{s.points}</li>)}</ul></section>
    <nav className="flex flex-wrap gap-4 text-cyan-300"><Link href={`/u/${username}`}>查看名片</Link><Link href="/docs/people">查看公开公式与搜索规则</Link><a href={`https://twitter.com/intent/tweet?${new URLSearchParams({text:p.user.id==='public-demo'?'AI Badge 合成示例 · Agent 可发现度':'我的 AI Badge · Agent 可发现度',url:`${base}/u/${username}/score`})}`} target="_blank" rel="noopener noreferrer">在 X 上分享</a><Link href="/#login">生成我的 Agent 名片</Link></nav>
  </main></>;
}
