import {EventEmitter} from 'node:events';
import {beforeEach,afterEach,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({lookup:vi.fn(),request:vi.fn()}));
vi.mock('node:dns/promises',()=>({lookup:mocks.lookup}));
vi.mock('node:https',()=>({request:mocks.request}));
import {safeProbe} from '../src/lib/safe-probe';
beforeEach(()=>{mocks.lookup.mockReset().mockResolvedValue([{address:'8.8.8.8',family:4}]);mocks.request.mockReset();});
afterEach(()=>vi.clearAllMocks());
function response(status=200,body='okay',headers:Record<string,string>={}) {
 mocks.request.mockImplementation((_options,callback)=>{
  const req=Object.assign(new EventEmitter(),{end:()=>{queueMicrotask(()=>{const res=Object.assign(new EventEmitter(),{statusCode:status,headers,destroy:()=>req.emit('close')});callback(res);res.emit('data',Buffer.from(body));res.emit('end');req.emit('close');});},destroy:(error:Error)=>{req.emit('error',error);req.emit('close');}});return req;
 });
}
it('pins the TLS socket to the validated IP while retaining the original hostname',async()=>{
 response();expect((await safeProbe('https://public.example/mcp')).text).toBe('okay');
 expect(mocks.request.mock.calls[0][0]).toMatchObject({hostname:'8.8.8.8',servername:'public.example',port:443,path:'/mcp',agent:false,headers:{Host:'public.example','Accept-Encoding':'identity'}});
});
it('rejects mixed DNS answers before any connection',async()=>{
 mocks.lookup.mockResolvedValue([{address:'8.8.8.8',family:4},{address:'127.0.0.1',family:4}]);
 await expect(safeProbe('https://public.example')).rejects.toThrow('not globally routable');expect(mocks.request).not.toHaveBeenCalled();
});
it('does not follow redirects or accept oversized bodies',async()=>{
 response(302,'',{location:'https://127.0.0.1/'});await expect(safeProbe('https://public.example')).rejects.toThrow('Redirects');expect(mocks.request).toHaveBeenCalledTimes(1);
 response(200,'x'.repeat(262145));await expect(safeProbe('https://public.example')).rejects.toThrow('256 KiB');
});
