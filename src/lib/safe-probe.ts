import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { checkServerIdentity } from 'node:tls';
import ipaddr from 'ipaddr.js';
import { isSafePublicUrl } from './safe-public-url';
export function isGlobalAddress(address:string) {
  try { return ipaddr.process(address).range()==='unicast'; } catch { return false; }
}
/** Resolve once, reject mixed/private answers, and pin the actual TLS connection to the approved IP. */
export async function safeProbe(url:string, options:{body?:string;headers?:Record<string,string>;deadline?:number}={}) {
  const target=new URL(url);
  if(!isSafePublicUrl(url)||target.protocol!=='https:'||target.username||target.password||(target.port&&target.port!=='443')) throw new Error('Unsafe public HTTPS URL');
  const deadline=Math.min(options.deadline??Infinity,Date.now()+8000), remaining=()=>Math.max(1,deadline-Date.now());
  let timer:ReturnType<typeof setTimeout>|undefined;
  const addresses=await Promise.race([lookup(target.hostname,{all:true}),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('DNS timeout')),remaining());})]).finally(()=>clearTimeout(timer));
  if(!addresses.length||addresses.some(a=>!isGlobalAddress(a.address))||Date.now()>=deadline) throw new Error('Destination is not globally routable');
  return new Promise<{status:number;headers:Record<string,string|string[]|undefined>;text:string}>((resolve,reject)=>{
    const selected=addresses[0];
    const req=request({hostname:selected.address,family:selected.family,port:443,servername:target.hostname,path:target.pathname+target.search,method:options.body?'POST':'GET',agent:false,
      checkServerIdentity:(_host,cert)=>checkServerIdentity(target.hostname,cert),
      headers:{...options.headers,Host:target.host,'Accept-Encoding':'identity',...(options.body?{'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(options.body))}:{})}},res=>{
      if((res.statusCode||0)>=300&&(res.statusCode||0)<400){res.destroy();reject(new Error('Redirects are not followed'));return;}
      if(res.headers['content-encoding']&&res.headers['content-encoding']!=='identity'){res.destroy();reject(new Error('Compressed responses are unsupported'));return;}
      const chunks:Buffer[]=[];let size=0;
      res.on('data',(data:Buffer)=>{size+=data.length;if(size>262144){req.destroy(new Error('Response exceeds 256 KiB'));}else chunks.push(data);});
      res.on('error',reject);res.on('end',()=>resolve({status:res.statusCode||0,headers:res.headers,text:Buffer.concat(chunks).toString('utf8')}));
    });
    const timeout=setTimeout(()=>req.destroy(new Error('Probe timeout')),remaining());
    req.on('close',()=>clearTimeout(timeout));req.on('error',reject);req.end(options.body);
  });
}
