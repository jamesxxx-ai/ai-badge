// Read-only contract check. Runs the exact script published in our own guide.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const base = process.argv[2] || JSON.parse(await readFile(".data/mcp-test-runtime.json", "utf8")).origin;
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(base) || ["https://ai-badge.vercel.app", "https://heyhere.vercel.app"].includes(base), "Only this project's local test or production origin is allowed");
const get = async path => {
  const r = await fetch(base + path, { signal: AbortSignal.timeout(30000) });
  assert.equal(r.status, 200, path);
  return r;
};
const guide = await (await get("/docs/first-call.md")).text();
const examples = await (await get("/docs/examples.json")).json();
const staticTools = await (await get("/docs/mcp-tools.json")).json();
const overview = await (await get("/docs.md")).text();
const overviewBlocks = [...overview.matchAll(/~~~json\n([\s\S]*?)\n~~~/g)].map(m => JSON.parse(m[1]));
const jsonBlocks = [...guide.matchAll(/~~~json\n([\s\S]*?)\n~~~/g)].map(m => JSON.parse(m[1]));
const client = new Client({ name: "ai-badge-first-call-check", version: "1.0" });
const checks = [];
assert.deepEqual(overviewBlocks.find(b => b.result?.structuredContent)?.result, {
  content: [{ type: "text", text: JSON.stringify(examples.content) }],
  structuredContent: examples.content, isError: false,
});
assert.deepEqual(overviewBlocks.find(b => b.method === "tools/call" && b.params.name === "get_tool_content")?.params.arguments,
  { username: "alexchen", toolId: examples.content.tool.id });
assert.ok(overviewBlocks.some(b => b.method === "initialize" && b.params.clientInfo && b.params.protocolVersion));
assert.ok(overviewBlocks.some(b => b.method === "notifications/initialized" && !Object.hasOwn(b, "id")));
assert.deepEqual(overviewBlocks.find(b => b.result?.isError === true)?.result,
  jsonBlocks.find(b => b.result?.isError === true)?.result);
checks.push("Overview contains exact initialization, read arguments, complete result envelope and error example");
for (const [alias, mime] of [["/first-call.md", "text/markdown"], ["/mcp-tools.json", "application/json"], ["/examples.json", "application/json"]]) {
  const [short, canonical] = await Promise.all([
    fetch(base + alias, { redirect: "manual", signal: AbortSignal.timeout(30000) }),
    get("/docs" + alias),
  ]);
  assert.equal(short.status, 200, alias + " must work without following a redirect");
  assert.equal(short.headers.get("location"), null);
  assert.ok(short.headers.get("content-type")?.startsWith(mime), alias);
  assert.equal(short.headers.get("cache-control"), canonical.headers.get("cache-control"));
  assert.equal(short.headers.get("access-control-allow-origin"), canonical.headers.get("access-control-allow-origin"));
  assert.equal(await short.text(), await canonical.text(), alias + " must return the canonical body unchanged");
  const head = await fetch(base + alias, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(30000) });
  assert.equal(head.status, 200, alias + " HEAD");
  assert.equal(await head.text(), "");
}
checks.push("Root documentation aliases return identical canonical content and headers with GET/HEAD 200, without redirects");
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(base + "/api/mcp")));
  const liveTools = await client.listTools();
  assert.deepEqual(staticTools.tools, liveTools.tools);
  for (const t of liveTools.tools.filter(t => t.annotations.readOnlyHint)) {
    assert.ok(jsonBlocks.some(b => JSON.stringify(b) === JSON.stringify(t.inputSchema)), t.name + " input schema must appear verbatim");
  }
  checks.push("GET tool definitions and Markdown input schemas exactly match live tools/list");
  for (const [name, args, sample] of [
    ["get_profile", { username: "alexchen" }, examples.profile],
    ["list_profile_tools", { username: "alexchen" }, examples.collection],
    ["get_tool_content", { username: "alexchen", toolId: examples.content.tool.id }, examples.content],
  ]) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, false);
    assert.deepEqual(result.structuredContent, sample);
    assert.deepEqual(JSON.parse(result.content[0].text), sample);
  }
  assert.deepEqual(await (await get("/api/v1/u/alexchen/profile.json")).json(), examples.profile);
  assert.deepEqual(await (await get("/api/v1/u/alexchen/agent.json")).json(), examples.collection);
  assert.equal(await (await get(new URL(examples.content.tool.entry.url).pathname)).text(), examples.content.content);
  checks.push("Complete profile, collection and artifact examples match live REST and MCP payloads");
  const missing = await fetch(base + "/api/v1/u/first-call-absent-profile/profile.json");
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), examples.notFound);
  const mcpError = await client.callTool({ name: "get_profile", arguments: { username: "first-call-absent-profile" } });
  assert.equal(mcpError.isError, true);
  assert.deepEqual(mcpError, jsonBlocks.find(b => b.result?.isError === true).result);
  checks.push("Documented REST and MCP missing-profile errors match the real service");
} finally { await client.close(); }

const snippet = guide.match(/~~~js\n([\s\S]*?)\n~~~/)?.[1];
assert.ok(snippet);
await mkdir(".data/agent-first-call", { recursive: true });
const script = ".data/agent-first-call/documented-client.mjs";
await writeFile(script, snippet);
const { stdout } = await promisify(execFile)(process.execPath, [script], { timeout: 120000, maxBuffer: 100000 });
const artifact = JSON.parse(stdout);
assert.equal(artifact.content, examples.content.content);
assert.equal(artifact.sha256, examples.content.tool.entry.sha256);
checks.push("Exact published Node.js walkthrough runs unchanged and verifies the downloaded Skill SHA-256");
const report = { at: new Date().toISOString(), base, checks, mcpVersion: client.getServerVersion()?.version, artifact: { name: artifact.name, sha256: artifact.sha256, bytes: Buffer.byteLength(artifact.content) } };
await writeFile(`.data/agent-first-call/${base.startsWith("https:") ? "production" : "local"}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
