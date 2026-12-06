import assert from 'node:assert/strict';
import fs from 'node:fs';
const base = (process.argv[2] || 'http://127.0.0.1:3142').replace(/\/$/, '');
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base) && base !== 'https://ai-badge.vercel.app') throw Error('Only local or production read-only checks allowed');
const paths = ['/', '/docs', '/docs/api', '/docs/mcp', '/docs/first-call'];
const rows = [];
for (const path of paths) {
 const r = await fetch(base + path, {headers:{accept:'text/html'}});
 const html = await r.text();
 assert.equal(r.status,200,path);
 assert.match(r.headers.get('content-type'),/text\/html/);
 assert.equal((html.match(/<h1\b/g)||[]).length,1,`${path}: one primary heading`);
 assert.ok(html.includes(`rel="canonical" href="${base}${path==='/'?'':path}"`),`${path}: canonical`);
 assert.ok(!/name="robots" content="[^"]*noindex/.test(html));
 for(const href of paths.slice(2)) assert.ok(html.includes(`href="${href}"`),`${path}: link ${href}`);
 if(path!=='/') {
   assert.match(html,/<article lang="en"/);
   assert.ok((html.match(/<h2\b/g)||[]).length>=3,`${path}: semantic sections`);
   const ld = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
   assert.equal(JSON.parse(ld[1])['@type'],'TechArticle');
 } else assert.match(html,/name="google-site-verification" content="9WBZSmKOt9xIzGmq5MuJcPA3FEnb4jVuWv_XalcyXxc"/);
 if(path==='/docs/first-call') assert.match(html,/<table>/);
 if(path==='/docs/mcp') for(const name of ['get_profile','list_profile_tools','get_tool_content','outputSchema','structuredContent']) assert.ok(html.includes(name));
 const rawPath = path==='/'?'/index.md':path==='/docs'?'/docs.md':`${path}.md`;
 const raw = await fetch(base+rawPath);
 const md = await raw.text(); assert.equal(raw.status,200);
 const negotiated = await fetch(base+path,{headers:{accept:'text/markdown'}});
 assert.equal(negotiated.status,200); assert.match(negotiated.headers.get('content-type'),/text\/markdown/);
 assert.equal(await negotiated.text(),md,`${path}: HTML and Markdown address the same source`);
 rows.push({path,status:r.status,h1:1,semanticHtml:true,markdownNegotiation:true});
}
const sitemap = await (await fetch(base+'/sitemap.xml')).text();
for(const p of paths.slice(1)) assert.ok(sitemap.includes(base+p));
const index = await (await fetch(base+'/llms.txt')).text();
for(const p of ['/docs/api.md','/docs/mcp.md','/docs/first-call.md'])assert.ok(index.includes(base+p));
const result={base,at:new Date().toISOString(),pages:rows,sitemap:true,index:true};
fs.mkdirSync('.data/searchable-docs',{recursive:true});
fs.writeFileSync(`.data/searchable-docs/${base.startsWith('https:')?'production':'local'}.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
