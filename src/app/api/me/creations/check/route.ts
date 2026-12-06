import { getCurrentUser } from '@/lib/auth';
import { prismaVerificationStore } from '@/lib/verification-prisma';
import { syncCreationChecks,runCreationCheck } from '@/lib/static-checks';
import { z } from 'zod';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 const user=await getCurrentUser();if(!user)return Response.json({error:'Unauthorized'},{status:401});
 const input=z.object({id:z.uuid()}).strict().safeParse(await req.json().catch(()=>null));if(!input.success)return Response.json({error:'Invalid creation ID'},{status:400});
 const quota=await prismaVerificationStore.rateLimit({key:`static-check:${user.id}`,limit:5,windowMs:60_000,nowMs:Date.now()});
 if(!quota.allowed)return Response.json({error:'Rate limited'},{status:429,headers:{'Retry-After':String(quota.retryAfterSec)}});
 await syncCreationChecks(user.id);const result=await runCreationCheck(user.id,input.data.id);
 return Response.json(result||{error:'Not found'},{status:result?200:404,headers:{'Cache-Control':'no-store'}});
}
