import { ImageResponse } from "next/og";
import { loadScoreProfile } from "@/lib/search-index";
import { computeDiscoverability } from "@/lib/discoverability";
import { summarizeVerification } from "@/lib/verification-summary";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const size={width:1200,height:630};
export const contentType="image/png";
export default async function ScoreImage({params}:{params:Promise<{username:string}>}) {
  const {username}=await params,p=await loadScoreProfile(username);
  if(!p)return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
  const score=computeDiscoverability(p),e=summarizeVerification(p),base=await getDynamicAppBaseUrl();
  return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',background:'#090d16',color:'#f1f5f9',padding:48,flexDirection:'column',justifyContent:'space-between',fontFamily:'sans-serif'}}>
    <div style={{display:'flex',justifyContent:'space-between',fontSize:28}}><span>AI Badge · Agent 可发现度</span><span>{new URL(base).host}</span></div>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><div style={{display:'flex',flexDirection:'column',gap:16}}><span style={{fontSize:42}}>{p.user.displayName.slice(0,28)}</span><span style={{fontSize:24}}>已验证 {e.verifiedCount} 项 · MCP 连接 {e.mcpConnections} 项</span><span style={{fontSize:20,color:'#94a3b8'}}>{p.user.id==='public-demo'?'合成示例':'自愿公开的信息完整度 · 非能力评级'}</span></div><span style={{fontSize:120,color:'#67e8f9'}}>{score.score}</span></div>
    <div style={{display:'flex',gap:24}}>{score.breakdown.map(d=><div key={d.dimension} style={{display:'flex',flex:1,flexDirection:'column',gap:14}}><span style={{fontSize:22}}>{d.dimension} {d.score}/{d.max}</span><div style={{display:'flex',height:12,background:'#334155',borderRadius:6}}><div style={{width:`${d.score/d.max*100}%`,background:'#34d399',height:12,borderRadius:6}}/></div></div>)}</div>
  </div>,{...size,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
