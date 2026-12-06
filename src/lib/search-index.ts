import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { defaultVisibility, canDiscover } from "./visibility";
import { readAiCreations } from "./ai-creations-input";
import { accountEvidence, summarizeVerification } from "./verification-summary";
import { computeDiscoverability } from "./discoverability";
import type { PublicService } from "./services-input";
import { isPublicPreview } from "./deployment-mode";
import { createDemoProfile } from "./demo-profile";

export const peopleQuerySchema = z.object({
  skill: z.string().trim().min(1).max(40).optional(), need: z.string().trim().min(1).max(200).optional(),
  limit: z.number().int().min(1).max(10).default(5),
}).strict().refine(v=>Boolean(v.skill||v.need),"Provide skill or need; there is no global directory.");
export type PeopleQuery = z.infer<typeof peopleQuerySchema>;
const normalize = (s:string)=>s.normalize("NFKC").trim().toLowerCase();
export function needTokens(need = "") { return [...new Set(Array.from(new Intl.Segmenter("zh",{granularity:"word"}).segment(normalize(need))).filter(s=>s.isWordLike).map(s=>s.segment))].slice(0,20); }
const searchInclude = { selfProfile:true, visibilitySetting:true, connectedAccounts:true,
  services:{orderBy:{sortOrder:"asc"}},toolLights:{include:{tool:{select:{isActive:true}}}},
} satisfies Prisma.UserInclude;
type SearchSource = Prisma.UserGetPayload<{ include: typeof searchInclude }>;
/** Bulk search projection shares the same visibility policy, without activity/catalog queries. */
export function projectSearchSource(u: SearchSource, freshnessDays = 7) {
  const vis=u.visibilitySetting??{...defaultVisibility,discoverableSince:null};
  const sp=u.selfProfile;
  const accounts=u.connectedAccounts.filter(a=>a.isPublic&&(a.provider==='GITHUB'?vis.showGithub:a.provider==='HUGGINGFACE'?vis.showHuggingFace:vis.showSocials));
  const gh=accounts.find(a=>a.provider==='GITHUB'),hf=accounts.find(a=>a.provider==='HUGGINGFACE');
  return { user:{id:u.id,username:u.username,displayName:u.displayName,avatarUrl:u.avatarUrl},visibility:vis,
    selfReported:{bio:vis.showBio?sp?.bio??null:null,city:vis.showCity?sp?.city??null:null,
      specialties:vis.showSpecialties?sp?.specialties??[]:[],productLinks:vis.showProducts?(Array.isArray(sp?.productLinksJson)?sp.productLinksJson:[]):[],
      creations:readAiCreations(sp?.creationsJson,vis.showCreations,false),currentStatus:vis.showCurrentStatus?sp?.currentStatus??'HIDDEN':'HIDDEN'},
    services:u.services.filter(s=>vis.showServices&&s.isPublic).map(s=>({...s,availableFrom:s.availableFrom?.toISOString()??null,provenance:'SELF_REPORTED'} as PublicService)),
    github:gh?{verification:accountEvidence(gh,Date.now(),freshnessDays)}:null,huggingFace:hf?{verification:accountEvidence(hf,Date.now(),freshnessDays)}:null,
    socials:accounts.filter(a=>['X','YOUTUBE','LINKEDIN'].includes(a.provider)).map(a=>({provider:a.provider,verification:accountEvidence(a,Date.now(),freshnessDays)})),
    toolsWall:{lights:u.toolLights.filter(t=>vis.showToolsWall&&t.isPublic&&t.tool.isActive&&(t.tier!=='SELF_REPORTED'||vis.showSelfReportedTools))},
  };
}
export function buildSearchRow(p: ReturnType<typeof projectSearchSource>) {
  const tags=[...new Set([...p.selfReported.specialties,...p.selfReported.creations.flatMap(c=>c.agents),...p.services.flatMap(s=>s.tags)].map(normalize))].slice(0,30);
  const headline=p.selfReported.bio?.slice(0,140)??null;
  const evidence=summarizeVerification(p);
  return {username:p.user.username,displayName:p.user.displayName,headline,tags,
    searchText:normalize([headline,...tags,...p.selfReported.creations.flatMap(c=>[c.title,c.description]),...p.services.map(s=>s.title)].filter(Boolean).join(' ')).slice(0,20000),
    oauthVerified:evidence.verifiedCount,semiVerified:evidence.mcpConnections,availability:p.selfReported.currentStatus,servicesCount:p.services.length,
    discoverScore:computeDiscoverability(p).score};
}
export async function rebuildSearchIndex(userId:string) {
  if(isPublicPreview()) return;
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const u=await tx.user.findUnique({where:{id:userId},include:searchInclude});
    if(!u||!canDiscover(u.visibilitySetting??{})) {await tx.profileSearchIndex.deleteMany({where:{userId}});return;}
    const config=await tx.systemConfig.findUnique({where:{key:'verification_freshness_days'}});
    const days=typeof config?.valueJson==='number'?Math.min(30,Math.max(1,config.valueJson)):7;
    const projected=projectSearchSource(u,days);
    const usage30d=projected.visibility.showUsageStats?await tx.toolUsageDaily.count({where:{userId,creationId:{in:projected.selfReported.creations.map(c=>c.id)},day:{gte:new Date(Date.now()-29*86400000).toISOString().slice(0,10)}}}):0;
    const row={...buildSearchRow(projected),usage30d};
    await tx.profileSearchIndex.upsert({where:{userId},create:{userId,...row},update:row});
  });
}
/** Post-commit index outages do not turn successful edits into misleading failed saves. */
export async function refreshSearchIndex(userId:string) {
  try {await rebuildSearchIndex(userId);return true;} catch {console.warn('Search index refresh deferred');return false;}
}
export function matchPerson(row:{tags:string[];searchText:string},q:PeopleQuery) {
  const skill=q.skill?normalize(q.skill):undefined, tokens=needTokens(q.need);
  const exact=skill?row.tags.filter(t=>t===skill):[];
  const skillFound=skill&&row.searchText.includes(skill);
  const terms=tokens.filter(t=>row.searchText.includes(t));
  const score=(exact.length?3:skillFound?1:0)+Math.min(10,terms.length);
  return {score,matched:{...(skill?{skill:exact.length?exact:skillFound?[skill]:[]}:{}),...(q.need?{need:terms}: {})}};
}
export function rankPeople<T extends {oauthVerified:number;semiVerified:number;relevance:number;usage30d:number;updatedAt:Date;username:string}>(rows:T[]) {
  return rows.filter(r=>r.relevance>0).sort((a,b)=>Number(b.oauthVerified>0)-Number(a.oauthVerified>0)||b.relevance-a.relevance||b.oauthVerified-a.oauthVerified||b.semiVerified-a.semiVerified||Math.min(3,Math.log1p(b.usage30d))-Math.min(3,Math.log1p(a.usage30d))||b.updatedAt.getTime()-a.updatedAt.getTime()||a.username.localeCompare(b.username));
}
const escapeLike=(v:string)=>v.replace(/[\\%_]/g,'\\$&');
export async function findPeople(q:PeopleQuery,base:string) {
  const terms=[...(q.skill?[normalize(q.skill)]:[]),...needTokens(q.need)];
  if(!terms.length) return {people:[],bounded:true,trust:'Self-reported needs match; not an endorsement.',isDemo:isPublicPreview()};
  if(isPublicPreview()) {
    const p=createDemoProfile();const row=buildSearchRow(p as unknown as ReturnType<typeof projectSearchSource>);const match=matchPerson(row,q);
    return {people:match.score?[toResult(row,match.matched,base,0)]:[],bounded:true,trust:'Synthetic example only; not a real provider.',isDemo:true};
  }
  const candidates=await prisma.profileSearchIndex.findMany({where:{AND:[{user:{visibilitySetting:{is:{discoverable:true,allowAgentRead:true}}}},{OR:terms.map(term=>({searchText:{contains:escapeLike(term),mode:'insensitive'}}))}]},orderBy:[{oauthVerified:'desc'},{updatedAt:'desc'},{username:'asc'}],take:200,select:{userId:true,updatedAt:true}});
  // Re-read all candidate public fields in one bounded query. Never return cached index fields.
  const [users,config]=await Promise.all([prisma.user.findMany({where:{id:{in:candidates.map(c=>c.userId)},visibilitySetting:{is:{discoverable:true,allowAgentRead:true}}},include:searchInclude}),prisma.systemConfig.findUnique({where:{key:'verification_freshness_days'}})]);
  const days=typeof config?.valueJson==='number'?Math.min(30,Math.max(1,config.valueJson)):7;
  const traffic=await prisma.toolUsageDaily.groupBy({by:["userId","creationId"],where:{userId:{in:users.filter(u=>u.visibilitySetting?.showUsageStats).map(u=>u.id)},day:{gte:new Date(Date.now()-29*86400000).toISOString().slice(0,10)}},_count:true});
  const ranked=rankPeople(users.map(u=>{const p=projectSearchSource(u,days),row=buildSearchRow(p),match=matchPerson(row,q);return {...row,matched:match.matched,relevance:match.score,showUsageStats:p.visibility.showUsageStats,usage30d:traffic.filter(t=>t.userId===u.id&&p.selfReported.creations.some(c=>c.id===t.creationId)).reduce((n,t)=>n+t._count,0),updatedAt:candidates.find(c=>c.userId===u.id)!.updatedAt};}));
  return {people:ranked.slice(0,q.limit).map(r=>toResult(r,r.matched,base,r.showUsageStats?r.usage30d:undefined)),bounded:true,trust:'Only opted-in public fields. Author statements and anonymous traffic are not recommendations.',isDemo:false};
}
function toResult(row:ReturnType<typeof buildSearchRow>,matched:ReturnType<typeof matchPerson>['matched'],base:string,usage30d:number|undefined) {
  return {username:row.username,displayName:row.displayName,headline:row.headline,profileUrl:`${base}/u/${encodeURIComponent(row.username)}`,agentUrl:`${base}/api/v1/u/${encodeURIComponent(row.username)}/profile.json`,tags:row.tags,verification:{oauthVerified:row.oauthVerified,semiVerified:row.semiVerified},availability:row.availability,servicesCount:row.servicesCount,matched,...(usage30d===undefined?{}:{usage30d})};
}

export async function loadScoreProfile(username:string) {
  if(username==='alexchen') return createDemoProfile();
  if(isPublicPreview()) return null;
  const u=await prisma.user.findFirst({where:{username,visibilitySetting:{is:{discoverable:true,allowAgentRead:true,showDiscoverScore:true}}},include:searchInclude});
  if(!u) return null;
  const config=await prisma.systemConfig.findUnique({where:{key:'verification_freshness_days'}});
  return projectSearchSource(u,typeof config?.valueJson==='number'?Math.min(30,Math.max(1,config.valueJson)):7);
}

export async function loadOwnDiscoverability(userId:string) {
  const u=await prisma.user.findUnique({where:{id:userId},include:searchInclude});
  if(!u)return null;
  const config=await prisma.systemConfig.findUnique({where:{key:'verification_freshness_days'}});
  return computeDiscoverability(projectSearchSource(u,typeof config?.valueJson==='number'?Math.min(30,Math.max(1,config.valueJson)):7));
}
