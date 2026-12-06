// Uses only the isolated local test fixture; never targets a deployed site.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const cfg=JSON.parse(await readFile('.data/mcp-test-runtime.json','utf8'));
assert.match(cfg.origin,/^http:\/\/127\.0\.0\.1:/);assert.match(cfg.databaseUrl,/@127\.0\.0\.1:/);
const db=new PrismaClient({datasourceUrl:cfg.databaseUrl}),base=cfg.origin,user='mcp-integration';
const headers={cookie:cfg.cookie,origin:base,'content-type':'application/json'};
const patch=async body=>{const r=await fetch(base+'/api/me',{method:'PATCH',headers,body:JSON.stringify(body)});assert.equal(r.status,200,await r.text());};
const get=path=>fetch(base+path,{headers:{'user-agent':'trust-integration-reader'}});
const search=async()=>{const r=await get('/api/v1/people?skill=unique-mcp-test&limit=20');assert.equal(r.status,200);return r.json();};
const service={title:'Unique MCP service',description:'Build a bounded MCP integration',tags:['unique-mcp-test'],priceMinMinor:2000,priceMaxMinor:5000,currency:'JPY',pricingUnit:'PER_PROJECT',deliveryDaysMin:3,deliveryDaysMax:7,availability:'AVAILABLE',availableFrom:null,contactMethod:'URL',contactUrl:'https://example.com/contact',isPublic:true};
const item={id:randomUUID(),title:'Unique reusable test',kind:'PROMPT',description:'Sort a provided list',agents:['unique-mcp-test'],url:'',content:'SORT PROVIDED INPUT',instructions:'Read the input and sort',delivery:'INLINE',format:'TEXT',trigger:'Sort a list',runtime:'Text client',inputs:'List',outputs:'Sorted list',dependencies:'None',isPublic:true};
const client=new Client({name:'trust-integration',version:'1.0'});
let defaultUser;
try{
 await db.verificationRateBucket.deleteMany({where:{key:{startsWith:'public-'}}});
 defaultUser=await db.user.create({data:{username:'default-'+Date.now(),displayName:'Defaults',visibilitySetting:{create:{}}},include:{visibilitySetting:true}});
 assert.equal(defaultUser.visibilitySetting.allowAgentRead,false);assert.equal(defaultUser.visibilitySetting.discoverable,false);assert.equal(defaultUser.visibilitySetting.showOnLeaderboard,false);
 assert.equal((await get('/api/v1/people')).status,400);
 await patch({selfProfile:{bio:'Public profile for integration testing, with explicit discovery consent.',specialties:['unique-mcp-test'],creations:[item]},visibility:{allowAgentRead:true,showCreations:true,showBio:true,showSpecialties:true,discoverable:false,showUsageStats:true,showServices:true,showDiscoverScore:true}});
 assert.equal((await search()).people.some(x=>x.username===user),false);
 const csrf=await fetch(base+'/api/me/services',{method:'PUT',headers:{...headers,origin:'https://evil.example'},body:JSON.stringify([service])});assert.equal(csrf.status,403);
 const saved=await fetch(base+'/api/me/services',{method:'PUT',headers,body:JSON.stringify([service])});assert.equal(saved.status,200,await saved.text());
 await patch({visibility:{discoverable:true}});
 const found=(await search()).people.find(x=>x.username===user);assert.ok(found);assert.equal(found.servicesCount,1);assert.ok(found.matched.skill.includes('unique-mcp-test'));assert.ok(!('id' in found));assert.ok(!('email' in found));
 const profile=await (await get(`/api/v1/u/${user}/profile.json`)).json();assert.equal(profile.services[0].price.min,2000);assert.equal(profile.services[0].provenance,'SELF_REPORTED');
 assert.equal(profile.tools.tools[0].staticCheck.status,'STATIC_CHECKED');assert.equal(profile.tools.tools[0].verification.runtimeTested,false);
 const html=await (await get(`/u/${user}`)).text();assert.ok(html.includes('ProfilePage'));assert.ok(html.includes('makesOffer'));assert.ok(html.includes('Unique MCP service'));
 assert.equal((await get(`/u/${user}/score`)).status,200);
 const og=await get(`/u/${user}/score/opengraph-image`);assert.equal(og.status,200);assert.match(og.headers.get('cache-control'),/no-store/);assert.match(og.headers.get('content-type'),/image\/png/);await og.arrayBuffer();
 await client.connect(new StreamableHTTPClientTransport(new URL(base+'/api/mcp'),{requestInit:{headers:{'user-agent':'trust-integration-reader'}}}));
 const result=await client.callTool({name:'find_people',arguments:{skill:'unique-mcp-test'}});assert.equal(result.isError,false);assert.ok(result.structuredContent.people.some(x=>x.username===user));
 const mcpProfile=await client.callTool({name:'get_profile',arguments:{username:user}});assert.equal(mcpProfile.isError,false);assert.deepEqual(mcpProfile.structuredContent.services,profile.services);
 // Owner REST reads excluded; repeated anonymous reads and MCP share one daily bucket.
 const content=`/api/v1/u/${user}/creations/${item.id}/content`;
 await fetch(base+content,{headers:{cookie:cfg.cookie,'user-agent':'owner-only'}});
 assert.equal(await db.toolUsageDaily.count({where:{userId:cfg.userId,creationId:item.id}}),0);
 await Promise.all(Array.from({length:6},()=>get(content)));
 assert.equal((await client.callTool({name:'get_tool_content',arguments:{username:user,toolId:item.id}})).isError,false);
 assert.equal(await db.toolUsageDaily.count({where:{userId:cfg.userId,creationId:item.id}}),1);
 assert.equal((await db.toolUsageTotal.findUnique({where:{userId_creationId:{userId:cfg.userId,creationId:item.id}}})).readerDays,1);
 const row=await db.toolUsageDaily.findFirst({where:{userId:cfg.userId}});assert.match(row.actorHash,/^[a-f0-9]{64}$/);
 await patch({visibility:{showUsageStats:false,showServices:false}});
 const hidden=await (await get(`/api/v1/u/${user}/profile.json`)).json();assert.deepEqual(hidden.services,[]);assert.ok(!('usage' in hidden.tools.tools[0]));
 assert.ok(!('usage30d' in (await search()).people.find(x=>x.username===user)));
 assert.ok(!(await (await get(`/u/${user}`)).text()).includes('Unique MCP service'));
 // Simulate a stale index by changing visibility without its post-commit refresh.
 await db.visibilitySetting.update({where:{userId:cfg.userId},data:{showBio:false,showSpecialties:false,showCreations:false}});
 assert.equal((await search()).people.some(x=>x.username===user),false);
 await patch({visibility:{discoverable:false}});
 assert.equal(await db.profileSearchIndex.count({where:{userId:cfg.userId}}),0);
 assert.equal((await get(`/u/${user}/score`)).status,404);assert.equal((await get(`/u/${user}/score/opengraph-image`)).status,404);
 assert.match(await (await get(`/u/${user}`)).text(),/noindex/);
 await patch({visibility:{allowAgentRead:false}});
 assert.equal((await get(content)).status,404);assert.equal((await client.callTool({name:'list_profile_tools',arguments:{username:user}})).isError,true);
 console.log('PASS explicit consent, service projections, CSRF, JSON-LD, score privacy, stale-index filtering, MCP output schemas, cross-protocol usage deduplication');
 // Independent search quota, resetting only isolated test buckets.
 await db.verificationRateBucket.deleteMany({where:{key:{startsWith:'public-search:'}}});
 for(let i=0;i<30;i++)assert.equal((await get('/api/v1/people?skill=mcp')).status,200);
 const limited=await get('/api/v1/people?skill=mcp');assert.equal(limited.status,429);assert.ok(Number(limited.headers.get('retry-after'))>0);assert.equal(limited.headers.get('ratelimit-remaining'),'0');
 console.log('PASS 31st search returns 429 with retry and quota headers');
}finally{
 await client.close().catch(()=>{});
 await patch({selfProfile:{creations:[]},visibility:{discoverable:false,allowAgentRead:true,showCreations:true,showBio:true,showSpecialties:true,showUsageStats:true,showServices:true}});
 await db.service.deleteMany({where:{userId:cfg.userId}});
 if(defaultUser)await db.user.delete({where:{id:defaultUser.id}});
 await db.verificationRateBucket.deleteMany({where:{key:{startsWith:'public-'}}});await db.$disconnect();
}
