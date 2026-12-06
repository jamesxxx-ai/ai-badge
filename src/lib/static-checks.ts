import { parseDocument } from 'yaml';
import { prisma } from './db';
import { creationExport,type AiCreation } from './ai-creations';
import { creationFingerprint } from './creation-evidence';
import { readAiCreations } from './ai-creations-input';
import { safeProbe } from './safe-probe';
export function checkInlineCreation(item:AiCreation) {
  const text=creationExport(item).text;
  if(item.kind==='SKILL') {
    const front=text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if(!front) throw new Error('SKILL.md needs YAML frontmatter');
    const doc=parseDocument(front[1],{uniqueKeys:true});if(doc.errors.length) throw new Error('Invalid YAML frontmatter');
    const data=doc.toJS({maxAliasCount:20});
    if(!data||typeof data.name!=='string'||!data.name.trim()||typeof data.description!=='string'||!data.description.trim()) throw new Error('Skill name and description required');
  } else if(item.format==='JSON') JSON.parse(text);
  else if(item.format==='YAML') {const doc=parseDocument(text);if(doc.errors.length) throw new Error('Invalid YAML');doc.toJS({maxAliasCount:20});}
  if(!text.trim()) throw new Error('Empty artifact');
  return 'Export syntax checked; no execution or compatibility test';
}
function rpc(text:string,id:number) {
  let value:unknown;
  try {value=JSON.parse(text);}catch {
    const messages=text.split(/\r?\n\r?\n/).map(event=>event.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n')).filter(Boolean);
    for(const message of messages){try{const parsed=JSON.parse(message);if(parsed.id===id)value=parsed;}catch{}}
  }
  const msg=value as {jsonrpc?:string;id?:number;error?:unknown;result?:Record<string,unknown>}|undefined;
  if(msg?.jsonrpc!=='2.0'||msg.id!==id||msg.error||!msg.result)throw new Error('Invalid MCP response');return msg.result;
}
export async function probeCreation(item:AiCreation,deadline=Date.now()+18000) {
  if(item.delivery==='INLINE') return checkInlineCreation(item);
  if(item.delivery!=='MCP_ENDPOINT') {
    const r=await safeProbe(item.url,{deadline});if(r.status!==200||!r.text.length)throw new Error('Artifact URL unavailable');
    return 'HTTPS URL reachable within 256 KiB; content and package behavior not executed';
  }
  const headers:Record<string,string>={Accept:'application/json, text/event-stream'};
  const init=await safeProbe(item.url,{headers,deadline,body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'ai-badge-static-check',version:'0.6.0'}}})});
  if(init.status!==200)throw new Error('MCP initialization failed');
  const result=rpc(init.text,1);if(!['2025-03-26','2025-06-18','2024-11-05'].includes(String(result.protocolVersion)))throw new Error('Unsupported MCP protocol');
  headers['MCP-Protocol-Version']=String(result.protocolVersion);
  const session=init.headers['mcp-session-id'];if(typeof session==='string'){if(!/^[\x21-\x7e]{1,1024}$/.test(session))throw new Error('Invalid MCP session');headers['Mcp-Session-Id']=session;}
  const ready=await safeProbe(item.url,{headers,deadline,body:JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})});
  if(ready.status<200||ready.status>=300)throw new Error('MCP notification rejected');
  const tools=await safeProbe(item.url,{headers,deadline,body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/list'})});
  if(tools.status!==200||!Array.isArray(rpc(tools.text,2).tools))throw new Error('MCP tools/list unavailable');
  return 'MCP initialize and tools/list completed; no tool invoked';
}
export async function syncCreationChecks(userId:string) {
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const profile=await tx.selfProfile.findUnique({where:{userId}}),items=readAiCreations(profile?.creationsJson,true,true),ids=items.map(x=>x.id);
    await tx.toolStaticCheck.deleteMany({where:{userId,creationId:{notIn:ids}}});
    await tx.toolUsageDaily.deleteMany({where:{userId,creationId:{notIn:ids}}});
    await tx.toolUsageTotal.deleteMany({where:{userId,creationId:{notIn:ids}}});
    for(const item of items){
      const old=await tx.toolStaticCheck.findUnique({where:{userId_creationId:{userId,creationId:item.id}}}),hash=creationFingerprint(item);
      if(old?.contentSha256===hash)continue;
      let status='PENDING',detail='External check pending; author can run a bounded check';
      if(item.delivery==='INLINE'){try{detail=checkInlineCreation(item);status='STATIC_CHECKED';}catch{detail='Artifact syntax check failed';status='FAILED';}}
      const data={contentSha256:hash,status,detail,checkedAt:new Date(),method:item.delivery==='INLINE'?'SYNTAX_ONLY':'HTTPS_DISCOVERY_ONLY'};
      await tx.toolStaticCheck.upsert({where:{userId_creationId:{userId,creationId:item.id}},create:{userId,creationId:item.id,...data},update:data});
    }
  });
}
export async function runCreationCheck(userId:string,creationId:string,deadline?:number) {
  const owner=await prisma.selfProfile.findUnique({where:{userId}}),item=readAiCreations(owner?.creationsJson,true,true).find(x=>x.id===creationId);
  if(!item)return null;
  const hash=creationFingerprint(item);let status='STATIC_CHECKED',detail='';
  try{detail=await probeCreation(item,deadline);}catch{status='FAILED';detail='Static check failed: URL, protocol or syntax unavailable. No code executed.';}
  // Only update the queued fingerprint: edits made while the request ran invalidate this result.
  await prisma.toolStaticCheck.updateMany({where:{userId,creationId,contentSha256:hash},data:{status,detail,checkedAt:new Date()}});
  return {status,detail,contentSha256:hash,runtimeTested:false};
}
