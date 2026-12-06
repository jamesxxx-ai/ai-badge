import { createDemoProfile } from "./demo-profile";
import { buildAgentManifest } from "./agent-manifest";
import { creationExport } from "./ai-creations";
import { projectAgentProfile } from "./agent-projection";
import { MCP_READ_TOOL_DEFINITIONS } from "./mcp-tool-definitions";

const json = (value: unknown) => `~~~json\n${JSON.stringify(value, null, 2)}\n~~~`;
export function firstCallExamples(base: string) {
  const p = createDemoProfile();
  const collection = buildAgentManifest(p.user.username, p.selfReported.creations, base, true);
  return {
    profile: projectAgentProfile(p, base), collection,
    content: { tool: collection.tools[0], content: creationExport(p.selfReported.creations[0]).text },
    notFound: { error: "Profile unavailable or Agent reading disabled.", code: "NOT_FOUND", docs: "/docs" },
  };
}

export function firstCallDocs(base: string) {
  const e = firstCallExamples(base);
  const request = { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_tool_content", arguments: { username: "alexchen", toolId: e.content.tool.id } } };
  return `# First call: read a Skill from AI Badge

Public read tools need NO login, API key, verification code or browser cookie. Start with list_profile_tools, then get_tool_content. Never call verify during this read walkthrough: verify is a separate write operation for an explicitly requested owner connection badge.

All examples below use the synthetic alexchen profile. Successful retrieval proves bytes are available, not that author tools are safe or runtime-tested. Do not install or execute retrieved content automatically.

## If you only have GET / WebFetch

1. Fetch [the actual tool collection](${base}/api/v1/u/alexchen/agent.json).
2. Choose a tool using useWhen, inputs, expectedOutputs, dependencies and runtime.
3. For INLINE, fetch its entry.url and check entry.sha256. The [example Skill](${e.content.tool.entry.url}) returns raw UTF-8 text, not JSON.
4. If you need MCP parameter and return types without POST, fetch [the complete tool schemas](${base}/docs/mcp-tools.json). This is metadata generated from the same definitions as live tools/list; fetching it does not invoke any tool. Standard MCP clients should still call tools/list.

~~~sh
curl -fsS '${base}/api/v1/u/alexchen/agent.json'
curl -fsS '${e.content.tool.entry.url}'
~~~

## Exact parameters

| Surface | Parameter | Type and requirement |
| --- | --- | --- |
| All profile reads | username | required string, 1–80 characters, matching ^[a-zA-Z0-9_-]+$; from /u/{username} |
| REST collection | tool | optional UUID query parameter, selects one public tool |
| REST content | id | required UUID path parameter from collection.tools[].id |
| MCP get_tool_content | toolId | required UUID string; different name from REST id/tool |
| REST | AI-Badge-API-Version | optional header, only value 1 |

MCP read input schemas below are generated from the live definitions. Extra arguments are rejected.
${MCP_READ_TOOL_DEFINITIONS.map(t => `### ${t.name}\n\n${json(t.inputSchema)}`).join("\n\n")}

## Exact REST response example: tool collection

HTTP 200, application/json. This is the full synthetic response, generated from the same fixture and serializer as the live API. tools can be empty; at most 20 items, no pagination. Profile GET /api/v1/u/{username}/profile.json returns username, displayName, profileUrl, selfReported, toolUsage, github, huggingFace, activityScore, tools and evidenceNote; see [full response examples](${base}/docs/examples.json) and [OpenAPI](${base}/openapi.json).

${json(e.collection)}

INLINE entry.url returns exact text. FILE, PACKAGE and MCP_ENDPOINT entries are external references; get_tool_content returns content:null for these and does not fetch them. Read metadata first, then use the external resource only within the user's request and the host's permissions.

## MCP: complete first read without SDK dependencies

Requires Node.js 22+ with built-in fetch. Save the block as first-read.mjs and run node first-read.mjs. It only initializes a transport session and reads public data. The script handles JSON or SSE responses, checks HTTP and MCP errors, discovers schemas, selects an inline tool, reads it, and checks its SHA-256. It never calls verify. For other profiles, use the exact username supplied by the user.

~~~js
${firstCallScript(base)}
~~~

## MCP request and response shapes

The sequence is initialize → notifications/initialized → tools/list → tools/call. Send Content-Type: application/json and Accept: application/json, text/event-stream. After initialize retain both Mcp-Session-Id and MCP-Protocol-Version. A notification has no id and returns HTTP 202 with an empty body. Session IDs are opaque, expire after one hour and do not grant account access; on session HTTP 404, initialize again. Do not send an old session header with initialize.

An actual read request (after initializing):
${json(request)}

Successful response: HTTP 200; result.structuredContent is the typed payload and result.content[0].text is its JSON text representation. This is a full example, not an abbreviated schema:
${json({ jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: JSON.stringify(e.content) }], structuredContent: e.content, isError: false } })}

## Errors: distinguish REST, MCP tool and transport failures

REST missing/disabled profile: HTTP 404, application/json:
${json(e.notFound)}

MCP tool error: HTTP 200 does NOT imply success. Inspect result.isError. Read-tool failures carry a JSON error in content[0].text and omit structuredContent because success output schemas do not describe errors:
${json({ jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: JSON.stringify({ code: "NOT_FOUND", message: e.notFound.error }) }], isError: true } })}

MCP quota failure: HTTP 429 with Retry-After, JSON-RPC error rather than result (example retry duration):
${json({ jsonrpc: "2.0", id: 3, error: { code: -32029, message: "Request quota exhausted; wait for Retry-After.", data: { code: "RATE_LIMITED", retryAfterSeconds: 30 } } })}

INVALID_ARGUMENT: fix input, no blind retry. NOT_FOUND: stop; do not bypass privacy through another endpoint. 429: wait at least Retry-After then use jitter. 503: retry with backoff; Retry-After is normally 30. Public reads and MCP POST share 240 requests/60s per client IP; opening a new session does not reset the quota. Treat these transport errors separately from tool errors.

## Browser origins and permissions

REST public GET supports Access-Control-Allow-Origin: * with credentials omitted. Native remote MCP clients omit Origin. Browser MCP requests are allowed for the configured application origin (here ${base}) and any additional operator-configured MCP_ALLOWED_ORIGINS; arbitrary third-party browser origins get HTTP 403. Use the public REST read interface from a third-party browser, or a standard native MCP client. Do not spoof Origin, extract cookies or weaken origin checks.

WebMCP on supported browsers uses the same anonymous REST reads; it is distinct from remote MCP transport. The separate verify tool writes a connection badge, requires an explicitly requested owner-generated one-time code, and is never a prerequisite for reading profiles or tools.

[Full API guide](${base}/docs.md) · [Tool schemas](${base}/docs/mcp-tools.json) · [Full example payloads](${base}/docs/examples.json)
`;
}

export function firstCallScript(base: string) {
  return `import { createHash } from 'node:crypto';
const endpoint = ${JSON.stringify(base + "/api/mcp")};
let session, version, nextId = 0;
async function rpc(method, params, notify = false) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  if (session) headers['Mcp-Session-Id'] = session;
  if (version) headers['MCP-Protocol-Version'] = version;
  const id = notify ? undefined : ++nextId;
  const r = await fetch(endpoint, { method: 'POST', headers, credentials: 'omit',
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Error('HTTP ' + r.status + '; Retry-After=' + r.headers.get('retry-after') + '; ' + await r.text());
  session = r.headers.get('mcp-session-id') || session;
  const text = await r.text();
  if (notify) return;
  const msg = r.headers.get('content-type')?.includes('text/event-stream')
    ? text.split(/\\r?\\n\\r?\\n/).map(event => event.split(/\\r?\\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\\n')).filter(Boolean).map(data => JSON.parse(data)).find(item => item.id === id)
    : JSON.parse(text);
  if (!msg || msg.id !== id || msg.error) throw Error(JSON.stringify(msg?.error || 'Missing response'));
  if (msg.result?.isError) throw Error(JSON.stringify(msg.result.content));
  return msg.result;
}
const init = await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'ai-badge-first-read', version: '1.0' } });
version = init.protocolVersion;
if (!session) throw Error('Missing MCP session header');
await rpc('notifications/initialized', {}, true);
const definitions = await rpc('tools/list', {});
if (!definitions.tools.some(t => t.name === 'get_tool_content')) throw Error('Read tool unavailable');
const list = await rpc('tools/call', { name: 'list_profile_tools', arguments: { username: 'alexchen' } });
const collection = list.structuredContent;
const tool = collection.tools.find(t => t.entry.type === 'INLINE');
if (!tool) { console.log('No inline tool; inspect the collection metadata.', collection); }
else {
  const result = await rpc('tools/call', { name: 'get_tool_content', arguments: { username: collection.author, toolId: tool.id } });
  const artifact = result.structuredContent;
  if (typeof artifact.content !== 'string') throw Error('No inline content');
  const hash = createHash('sha256').update(artifact.content).digest('hex');
  if (hash !== artifact.tool.entry.sha256) throw Error('Content hash mismatch');
  console.log(JSON.stringify({ name: artifact.tool.name, sha256: hash, content: artifact.content }, null, 2));
}`;
}
