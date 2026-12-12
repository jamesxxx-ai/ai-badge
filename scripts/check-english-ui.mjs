import assert from 'node:assert/strict';
// Read-only release check. User-authored profiles are intentionally excluded.
const base=(process.argv[2] || 'http://127.0.0.1:3124').replace(/\/$/,'');
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) && !['https://ai-badge.vercel.app','https://heyhere.vercel.app'].includes(base)) throw Error('Only local or production read-only checks allowed');
for(const path of ['/','/u/alexchen','/try','/login','/for-agents','/privacy','/docs','/docs/people','/verify']){
 const r=await fetch(base+path);const h=await r.text();assert.equal(r.status,200,path);assert.match(h,/<html[^>]+lang="en"/);
 const text=h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<[^>]*>/g,'');assert.ok(!/[\u3400-\u9fff]/u.test(text),path+' contains Chinese interface text');
 console.log('PASS English SSR',path);
}
const md=await fetch(base+'/for-agents',{headers:{accept:'text/markdown'}});assert.match(md.headers.get('content-type'),/text\/markdown/);assert.equal(md.status,200);console.log('PASS agent entry Markdown negotiation');
