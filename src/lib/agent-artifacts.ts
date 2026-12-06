import { prisma } from './db';
import { createDemoProfile } from './demo-profile';
import { isPublicPreview } from './deployment-mode';
import { readAiCreations } from './ai-creations-input';
import { loadCreationEvidence } from './tool-usage';
export async function loadAgentArtifacts(username:string) {
  if(username==='alexchen') { const p=createDemoProfile();return {user:p.user,items:p.selfReported.creations,evidence:{}}; }
  if(isPublicPreview()) return null;
  const p=await prisma.user.findUnique({where:{username},select:{id:true,username:true,selfProfile:{select:{creationsJson:true}},visibilitySetting:{select:{allowAgentRead:true,showCreations:true,showUsageStats:true}}}});
  if(!p?.visibilitySetting?.allowAgentRead) return null;
  const items=p.visibilitySetting.showCreations?readAiCreations(p.selfProfile?.creationsJson,true).filter(x=>x.isPublic):[];
  const evidence=await loadCreationEvidence(p.id,items,p.visibilitySetting.showUsageStats);
  return {user:{id:p.id,username:p.username},items,evidence};
}
