import { createHmac } from 'node:crypto';
import type { UsageSource } from '@prisma/client';
import { prisma } from './db';
import { trustedClientAddress } from './public-read-limit';
import { isPublicPreview } from './deployment-mode';
import { creationFingerprint, type CreationEvidenceMap } from './creation-evidence';
import type { AiCreation } from './ai-creations';
export type UsageContext = { actorHash: string; day: string; source: UsageSource; ownerId?: string };
export function usageContext(req: Request, source: UsageSource, ownerId?: string, now = new Date()): UsageContext | undefined {
  if (req.method === 'HEAD' || isPublicPreview() || !process.env.APP_SECRET) return;
  const day=now.toISOString().slice(0,10);
  return { day, source, ownerId, actorHash:createHmac('sha256',process.env.APP_SECRET).update(JSON.stringify([day,trustedClientAddress(req),req.headers.get('user-agent')?.slice(0,255)||''])).digest('hex') };
}
export async function recordToolUsage(userId: string, creationId: string, ctx?: UsageContext) {
  if (!ctx || userId==='public-demo' || ctx.ownerId===userId) return;
  try {
    await prisma.$transaction(async tx=>{
      // Serialize with profile edits, so deleted/hidden artifacts cannot gain orphan traffic.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      const owner=await tx.user.findUnique({where:{id:userId},include:{selfProfile:true,visibilitySetting:true}});
      const {readAiCreations}=await import('./ai-creations-input');
      if(!owner?.visibilitySetting?.allowAgentRead || !owner.visibilitySetting.showCreations || !readAiCreations(owner.selfProfile?.creationsJson,true).some(x=>x.id===creationId&&x.isPublic)) return;
      const inserted=await tx.toolUsageDaily.createMany({data:[{userId,creationId,day:ctx.day,actorHash:ctx.actorHash,source:ctx.source}],skipDuplicates:true});
      if(inserted.count) await tx.toolUsageTotal.upsert({where:{userId_creationId:{userId,creationId}},create:{userId,creationId,readerDays:1},update:{readerDays:{increment:1}}});
    });
  } catch { console.warn('Anonymous artifact usage could not be recorded'); }
}
export async function loadCreationEvidence(userId:string,items:AiCreation[],showUsage:boolean):Promise<CreationEvidenceMap> {
  if(!items.length || userId==='public-demo') return {};
  const ids=items.map(x=>x.id), cutoff=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
  const [checks,totals,counts]=await Promise.all([
    prisma.toolStaticCheck.findMany({where:{userId,creationId:{in:ids}}}),
    showUsage?prisma.toolUsageTotal.findMany({where:{userId,creationId:{in:ids}}}):[],
    showUsage?prisma.toolUsageDaily.groupBy({by:['creationId'],where:{userId,creationId:{in:ids},day:{gte:cutoff}},_count:true}):[],
  ]);
  return Object.fromEntries(items.map(item=>{
    const check=checks.find(x=>x.creationId===item.id),total=totals.find(x=>x.creationId===item.id);
    return [item.id,{
      ...(showUsage?{usage:{readerDays30d:counts.find(x=>x.creationId===item.id)?._count||0,readerDaysTotal:total?.readerDays||0,since:total?.since.toISOString()||new Date().toISOString(),trust:'UNVERIFIED_TRAFFIC' as const,method:'IP + user-agent HMAC; one reader-day per artifact across REST/MCP; anonymous, not authenticated agents'}}:{}),
      ...(check&&check.contentSha256===creationFingerprint(item)?{staticCheck:{status:check.status==='STATIC_CHECKED'&&check.checkedAt.getTime()<Date.now()-7*86400000?'EXPIRED':check.status,checkedAt:check.checkedAt.toISOString(),contentSha256:check.contentSha256,method:check.method,detail:check.detail}}:{}),
    }];
  }));
}
