import {describe,it,expect,vi,afterEach} from 'vitest';
import {servicesSchema,projectService} from '../src/lib/services-input';
import {defaultVisibility} from '../src/lib/visibility';
import {createDemoProfile} from '../src/lib/demo-profile';
import {accountEvidence,summarizeVerification} from '../src/lib/verification-summary';
import {computeDiscoverability} from '../src/lib/discoverability';
import {peopleQuerySchema,matchPerson,rankPeople} from '../src/lib/search-index';
import {checkInlineCreation} from '../src/lib/static-checks';
import {isGlobalAddress,safeProbe} from '../src/lib/safe-probe';
import {creationFingerprint} from '../src/lib/creation-evidence';
import {usageContext} from '../src/lib/tool-usage';
import {exchangeRefreshToken,OAuthRefreshError} from '../src/lib/providers/oauth-refresh';
import {profileJsonLd} from '../src/lib/profile-jsonld';
import {callAgentReadTool} from '../src/lib/mcp-agent-tools';
import {MCP_READ_TOOL_DEFINITIONS} from '../src/lib/mcp-tool-definitions';
afterEach(()=>vi.unstubAllEnvs());
describe('people/service/privacy contracts',()=>{
 it('defaults both public discovery and agent reads to explicit consent',()=>{expect(defaultVisibility).toMatchObject({discoverable:false,allowAgentRead:false,showOnLeaderboard:false});});
 it('requires nonempty bounded search input and does not interpret SQL wildcards',async()=>{
  for(const q of [{},{skill:' '},{need:'a'.repeat(201)},{skill:'mcp',limit:11},{skill:'mcp',limit:0},{skill:'mcp',offset:1}])expect(peopleQuerySchema.safeParse(q).success).toBe(false);
  expect(matchPerson({tags:['mcp'],searchText:'mcp developer'},{skill:'%',limit:5}).score).toBe(0);
  expect((await callAgentReadTool('find_people',{},'https://example.com')).isError).toBe(true);
  expect(MCP_READ_TOOL_DEFINITIONS.some(t=>t.name==='find_people')).toBe(true);
 });
 it('ranks fresh verified matches ahead while dropping irrelevant candidates',()=>{
  const common={semiVerified:0,usage30d:0,updatedAt:new Date()};
  const rows=rankPeople([{...common,username:'self',oauthVerified:0,relevance:10},{...common,username:'verified',oauthVerified:1,relevance:1},{...common,username:'irrelevant',oauthVerified:4,relevance:0}]);
  expect(rows.map(x=>x.username)).toEqual(['verified','self']);
 });
 it('validates monetary units, ownership hooks, price/day bounds and contact URLs',()=>{
  const {provenance,...service}=createDemoProfile().services[0];
  expect(servicesSchema.safeParse([service]).success).toBe(true);
  for(const change of [{priceMinMinor:200,priceMaxMinor:100},{deliveryDaysMin:8,deliveryDaysMax:2},{currency:'BTC'},{contactUrl:'http://example.com'},{contactUrl:'https://127.0.0.1/'},{inquiryEnabled:true},{contactMethod:'PLATFORM_INQUIRY'}])expect(servicesSchema.safeParse([{...service,...change}]).success).toBe(false);
  expect(servicesSchema.safeParse(Array.from({length:11},()=>({...service,id:undefined}))).success).toBe(false);
  expect(projectService({...service,currency:'JPY',priceMinMinor:2000,priceMaxMinor:5000,provenance}).price.min).toBe(2000);
  expect(projectService({...service,currency:'USD',priceMinMinor:2000,priceMaxMinor:5000,provenance}).price.min).toBe(20);
 });
 it('separates fresh OAuth, ownership-only, stale and reauthorization evidence',()=>{
  const a={provider:'X',verificationMethod:'OAUTH',encryptedAccessToken:'opaque',lastSyncStatus:'OK',metricsVerifiedAt:new Date()};
  expect(accountEvidence(a).status).toBe('VERIFIED');
  expect(accountEvidence({...a,lastSyncStatus:'REAUTH_REQUIRED'}).isOAuthVerified).toBe(false);
  expect(accountEvidence({...a,verificationMethod:'DEV_PUBLIC_HANDLE'}).status).toBe('SELF_REPORTED');
  expect(accountEvidence({...a,provider:'LINKEDIN'}).status).toBe('OWNERSHIP_VERIFIED');
  expect(accountEvidence({...a,metricsVerifiedAt:new Date(0)}).status).toBe('STALE');
  expect(summarizeVerification(createDemoProfile()).verifiedCount).toBe(0);
 });
 it('never treats synthetic sameAs as OAuth evidence; score and missing steps sum to 100',()=>{
  const p=createDemoProfile(),score=computeDiscoverability(p);
  expect(profileJsonLd(p,'https://example.com').mainEntity.sameAs).toEqual([]);
  expect(score.score+score.nextSteps.reduce((n,x)=>n+x.points,0)).toBe(100);
  expect(score.breakdown.map(x=>x.max)).toEqual([30,30,25,15]);
 });
});
describe('artifact trust and traffic',()=>{
 it('checks syntax without execution and fingerprints content changes',()=>{
  const item=createDemoProfile().selfReported.creations[0];expect(checkInlineCreation(item)).toContain('no execution');
  expect(()=>checkInlineCreation({...item,content:'---\nname: [broken\n---\nhello'})).toThrow();
  expect(creationFingerprint({...item,content:item.content+' changed'})).not.toBe(creationFingerprint(item));
 });
 it('rejects loopback, private, mapped, reserved and link-local destinations',async()=>{
  for(const ip of ['127.0.0.1','10.0.0.1','169.254.169.254','::1','::ffff:127.0.0.1','fc00::1','100.64.0.1','0.0.0.0','192.0.2.1'])expect(isGlobalAddress(ip),ip).toBe(false);
  expect(isGlobalAddress('8.8.8.8')).toBe(true);
  await expect(safeProbe('https://127.0.0.1/')).rejects.toThrow();
  await expect(safeProbe('https://example.com:444/')).rejects.toThrow();
 });
 it('uses daily salted hashes across protocols, ignores untrusted proxy headers and skips HEAD',()=>{
  vi.stubEnv('DATABASE_URL','postgresql://local-test');vi.stubEnv('APP_SECRET','test-secret');vi.stubEnv('PUBLIC_PREVIEW','false');vi.stubEnv('VERCEL','0');
  const req=new Request('https://example.com',{headers:{'user-agent':'agent','x-forwarded-for':'1.2.3.4'}}),day=new Date('2026-12-07');
  const a=usageContext(req,'REST_CONTENT',undefined,day)!;
  expect(a.actorHash).toMatch(/^[a-f0-9]{64}$/);expect(a.actorHash).not.toContain('1.2.3.4');
  expect(usageContext(req,'MCP_GET_TOOL_CONTENT',undefined,day)?.actorHash).toBe(a.actorHash);
  expect(usageContext(req,'REST_CONTENT',undefined,new Date('2026-12-08'))?.actorHash).not.toBe(a.actorHash);
  expect(usageContext(new Request(req,{method:'HEAD'}),'REST_CONTENT')).toBeUndefined();
 });
});
describe('OAuth refresh grant',()=>{
 it('uses confidential X credentials and preserves omitted rotating tokens',async()=>{
  vi.stubEnv('X_CLIENT_ID','test-id');vi.stubEnv('X_CLIENT_SECRET','test-secret');
  const fetcher=vi.fn(async(_url: unknown,_init?: RequestInit)=>Response.json({access_token:'new',expires_in:7200}));
  const result=await exchangeRefreshToken('X','refresh-old',fetcher as typeof fetch);
  expect(result.refreshToken).toBe('refresh-old');
  expect(String(fetcher.mock.calls[0]?.[1]?.body)).toContain('grant_type=refresh_token');
 });
 it('marks invalid_grant for reauthorization and never retries it',async()=>{
  vi.stubEnv('GOOGLE_CLIENT_ID','test-id');vi.stubEnv('GOOGLE_CLIENT_SECRET','test-secret');
  const fetcher=vi.fn(async()=>Response.json({error:'invalid_grant'},{status:400}));
  await expect(exchangeRefreshToken('YOUTUBE','old',fetcher as typeof fetch)).rejects.toEqual(new OAuthRefreshError('REAUTH_REQUIRED'));
  expect(fetcher).toHaveBeenCalledTimes(1);
 });
});
