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
  if(!p) return {title:"Scorecard unavailable — Here",robots:{index:false,follow:false}};
  const base=await getDynamicAppBaseUrl(),url=`${base}/u/${encodeURIComponent(username)}/score`;
  return {title:`${p.user.displayName} · Agent discoverability — Here`,description:"A measure of voluntarily public information, not professional ability or reputation.",alternates:{canonical:url},openGraph:{url,images:[{url:`${url}/opengraph-image`,width:1200,height:630}]},twitter:{card:'summary_large_image' as const}};
}
export default async function Score({params}:{params:Promise<{username:string}>}) {
  const {username}=await params,p=await loadScoreProfile(username);if(!p)notFound();
  const score=computeDiscoverability(p),verification=summarizeVerification(p),base=await getDynamicAppBaseUrl();
  return <><Navbar/><main className="mx-auto max-w-3xl space-y-6 px-5 py-12">
    <h1 className="text-3xl font-bold">{p.user.displayName} · Agent discoverability</h1>
    {p.user.id==='public-demo'&&<p className="text-amber-200">Synthetic example, not a real person's score.</p>}
    <p className="text-6xl font-extrabold text-cyan-300">{score.score}<span className="text-2xl text-slate-500"> / 100</span></p>
    <p>Verified {verification.verifiedCount} accounts · MCP connections: {verification.mcpConnections} items</p>
    <p className="text-sm leading-7 text-slate-400">{score.note} Calculated from current public fields, separately from AI activity and Ora's website score. Disabling discovery, agent reading, or score sharing makes this page unavailable. We cannot recall previews already cached by external platforms.</p>
    <div className="space-y-4">{score.breakdown.map(d=><section key={d.dimension}><h2>{d.dimension} {d.score}/{d.max}</h2><div role="progressbar" aria-label={d.dimension} aria-valuenow={d.score} aria-valuemin={0} aria-valuemax={d.max} className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400" style={{width:`${100*d.score/d.max}%`}}/></div></section>)}</div>
    <CopyShareLink url={`${base}/u/${encodeURIComponent(username)}/score`}/>
    <section><h2 className="text-xl font-semibold">Optional next steps</h2><p className="my-2 text-sm text-slate-400">Share only what you want to. A perfect score is not the goal.</p><ul className="list-disc space-y-2 pl-5">{score.nextSteps.map(s=><li key={s.action}>{s.action}：+{s.points}</li>)}</ul></section>
    <nav className="flex flex-wrap gap-4 text-cyan-300"><Link href={`/u/${username}`}>View profile</Link><Link href="/docs/people">View the formula & search rules</Link><a href={`https://twitter.com/intent/tweet?${new URLSearchParams({text:p.user.id==='public-demo'?"Here synthetic example · Agent discoverability":"My Here · Agent discoverability",url:`${base}/u/${username}/score`})}`} target="_blank" rel="noopener noreferrer">Share on X</a><Link href="/#login">Create my page</Link></nav>
  </main></>;
}
