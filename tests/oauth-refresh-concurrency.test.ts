import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest';
const mock=vi.hoisted(()=>({findUnique:vi.fn(),updateMany:vi.fn()}));
vi.mock('../src/lib/db',()=>({prisma:{connectedAccount:mock}}));
import {refreshProviderToken} from '../src/lib/providers/oauth-refresh';
import {encryptSecret,decryptSecret} from '../src/lib/crypto';
beforeEach(()=>{vi.stubEnv('X_CLIENT_ID','test-id');vi.stubEnv('X_CLIENT_SECRET','test-secret');vi.clearAllMocks();});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
function fixture(){
 const state:Record<string,any>={id:'account',provider:'X',encryptedAccessToken:encryptSecret('old-access'),encryptedRefreshToken:encryptSecret('old-refresh'),tokenExpiresAt:new Date(0),lastSyncStatus:'OK',refreshLeaseId:null,refreshLeaseUntil:null};
 mock.findUnique.mockImplementation(async()=>({...state}));
 mock.updateMany.mockImplementation(async({where,data})=>{
  if(Object.entries(where).some(([k,v])=>k!=='OR'&&state[k]!==v))return {count:0};
  if(where.OR&&state.refreshLeaseUntil&&state.refreshLeaseUntil>Date.now())return {count:0};
  Object.assign(state,data);return {count:1};
 });return state;
}
describe('rotating refresh leases',()=>{
 it('allows exactly one concurrent redemption and persists the rotated grant',async()=>{
  const state=fixture();let release!:(v:Response)=>void;
  const fetcher=vi.fn(()=>new Promise<Response>(resolve=>{release=resolve;}));vi.stubGlobal('fetch',fetcher);
  const first=refreshProviderToken('account');await vi.waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
  await expect(refreshProviderToken('account')).rejects.toMatchObject({code:'REFRESH_BUSY'});
  release(Response.json({access_token:'new-access',refresh_token:'rotated',expires_in:7200}));
  const result=await first;expect(result.accessToken).toBe('new-access');expect(decryptSecret(state.encryptedRefreshToken)).toBe('rotated');expect(state.refreshLeaseId).toBeNull();
 });
 it('cannot overwrite a reconnect made while the external request was running',async()=>{
  const state=fixture();let release!:(v:Response)=>void;
  vi.stubGlobal('fetch',vi.fn(()=>new Promise<Response>(resolve=>{release=resolve;})));
  const pending=refreshProviderToken('account');await vi.waitFor(()=>expect(state.refreshLeaseId).not.toBeNull());
  state.encryptedAccessToken=encryptSecret('reconnected');state.refreshLeaseId=null;
  release(Response.json({access_token:'obsolete',refresh_token:'obsolete',expires_in:7200}));
  await expect(pending).rejects.toMatchObject({code:'REFRESH_BUSY'});expect(decryptSecret(state.encryptedAccessToken)).toBe('reconnected');
 });
 it('marks rejected grants as reauthorization required and skips fresh tokens',async()=>{
  const state=fixture();const fetcher=vi.fn(async()=>Response.json({error:'invalid_grant'},{status:400}));vi.stubGlobal('fetch',fetcher);
  await expect(refreshProviderToken('account')).rejects.toMatchObject({code:'REAUTH_REQUIRED'});expect(state.lastSyncStatus).toBe('REAUTH_REQUIRED');expect(state.refreshLeaseId).toBeNull();
  state.lastSyncStatus='OK';state.tokenExpiresAt=new Date(Date.now()+3600000);
  expect((await refreshProviderToken('account')).accessToken).toBe('old-access');expect(fetcher).toHaveBeenCalledTimes(1);
 });
});
