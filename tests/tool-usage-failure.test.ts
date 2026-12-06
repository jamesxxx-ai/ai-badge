import {it,expect,vi} from 'vitest';
vi.mock('../src/lib/db',()=>({prisma:{$transaction:vi.fn(async()=>{throw new Error('simulated write outage');})}}));
vi.mock('../src/lib/agent-artifacts',async()=>{const {createDemoProfile}=await import('../src/lib/demo-profile');const p=createDemoProfile();return {loadAgentArtifacts:vi.fn(async()=>({user:{...p.user,id:'real-fixture'},items:p.selfReported.creations,evidence:{}}))};});
import {readAgentContent} from '../src/lib/agent-reader';
it('delivers the artifact even when anonymous usage storage fails',async()=>{
 const warning=vi.spyOn(console,'warn').mockImplementation(()=>{});
 const result=await readAgentContent('fixture','b4c09561-a722-423f-9469-113f454ccfd1','https://example.com',{day:'2026-12-07',actorHash:'a'.repeat(64),source:'REST_CONTENT'});
 expect(result.content).toContain('name:');expect(warning).toHaveBeenCalled();warning.mockRestore();
});
