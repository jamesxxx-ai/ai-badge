import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { refreshAllUserPlatforms } from '@/lib/providers/oauth';
import { refreshSearchIndex } from '@/lib/search-index';
import { refreshDeadline } from '@/lib/refresh-budget';
import { runCreationCheck } from '@/lib/static-checks';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(req:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(process.env.NODE_ENV==='production'&&(!secret||req.headers.get('authorization')!==`Bearer ${secret}`))return NextResponse.json({error:'Unauthorized cron trigger'},{status:401});
 const deadline=Date.now()+50_000;
 await prisma.verificationRateBucket.deleteMany({where:{expiresAt:{lt:new Date()}}});
 await prisma.toolUsageDaily.deleteMany({where:{day:{lt:new Date(Date.now()-90*86400000).toISOString().slice(0,10)}}});
 const users=await prisma.user.findMany({select:{id:true},orderBy:[{platformRefreshAttemptAt:{sort:'asc',nulls:'first'}},{id:'asc'}],take:200});
 let refreshedUsers=0;
 for(const u of users){
  if(Date.now()>deadline-9000)break;
  await prisma.user.update({where:{id:u.id},data:{platformRefreshAttemptAt:new Date()}});
  try { await refreshDeadline.run(deadline,()=>refreshAllUserPlatforms(u.id,false,deadline)); } catch { console.warn("Scheduled user refresh deferred"); }
  await refreshSearchIndex(u.id);refreshedUsers++;
 }
 if(Date.now()<deadline-9000){
  const pending=await prisma.toolStaticCheck.findFirst({where:{status:'PENDING'},orderBy:{checkedAt:'asc'}});
  if(pending)await runCreationCheck(pending.userId,pending.creationId,deadline);
 }
 return NextResponse.json({ok:true,refreshedUsers,remainingForNextRun:users.length-refreshedUsers,ranAt:new Date().toISOString()},{headers:{'Cache-Control':'no-store'}});
}
