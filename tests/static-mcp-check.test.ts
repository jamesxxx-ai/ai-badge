import {it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({safeProbe:vi.fn()}));
vi.mock('../src/lib/safe-probe',()=>mocks);
import {probeCreation} from '../src/lib/static-checks';
import {createDemoProfile} from '../src/lib/demo-profile';
it('performs only bounded MCP discovery and validates the returned protocol',async()=>{
 mocks.safeProbe.mockResolvedValueOnce({status:200,headers:{'mcp-session-id':'test-session'},text:JSON.stringify({jsonrpc:'2.0',id:1,result:{protocolVersion:'2025-03-26',capabilities:{tools:{}}}})})
 .mockResolvedValueOnce({status:202,headers:{},text:''})
 .mockResolvedValueOnce({status:200,headers:{},text:JSON.stringify({jsonrpc:'2.0',id:2,result:{tools:[]}})});
 const item={...createDemoProfile().selfReported.creations[0],kind:'MCP' as const,delivery:'MCP_ENDPOINT' as const,url:'https://public.example/mcp'};
 expect(await probeCreation(item)).toContain('no tool invoked');
 expect(mocks.safeProbe.mock.calls.map(c=>JSON.parse(c[1].body).method)).toEqual(['initialize','notifications/initialized','tools/list']);
 expect(mocks.safeProbe.mock.calls[2][1].headers).toMatchObject({'Mcp-Session-Id':'test-session','MCP-Protocol-Version':'2025-03-26'});
});
