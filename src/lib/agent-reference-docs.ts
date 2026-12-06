import { agentOpenApi } from "./agent-openapi";
import { firstCallExamples } from "./agent-first-call";
import { MCP_READ_TOOL_DEFINITIONS } from "./mcp-tool-definitions";
const json = (value: unknown) => `~~~json\n${JSON.stringify(value, null, 2)}\n~~~`;

export function apiReferenceDocs(base: string) {
  const e = firstCallExamples(base);
  const api = agentOpenApi(base);
  return `# AI Badge REST API documentation

Read public AI profiles and reusable Agent Skills through anonymous HTTP GET requests. No login, API key, browser cookie or MCP session is required. Authors must enable Agent reading; private or hidden resources return 404.

## Quick start: retrieve a Skill

All example data belongs to the synthetic alexchen profile. First get the collection, select an entry by useWhen, inputs, expectedOutputs, runtime and dependencies, then fetch its entry.url.

~~~sh
curl -fsS '${base}/api/v1/u/alexchen/agent.json'
curl -fsS '${e.content.tool.entry.url}'
~~~

The second request returns raw UTF-8 text, not JSON. Check its SHA-256 against entry.sha256 before loading it. Downloading is not execution approval; author compatibility claims are not runtime verification.

## Endpoints and required parameters

Base URL: ${base}. Public REST accepts GET, HEAD and OPTIONS. AI-Badge-API-Version: 1 is an optional header. Username is required on profile routes, 1–80 characters matching ^[a-zA-Z0-9_-]+$. Content id is a UUID from tools[].id. The collection's optional tool query parameter selects a UUID; it is not named toolId (that name belongs to MCP).

${Object.entries(api.paths).map(([path, definition]) => `### GET ${path}\n\n${definition.get.summary}\n\n${json(definition.get.parameters)}`).join("\n\n")}

## Complete response example: tool collection

HTTP 200, application/json. At most 20 tools; an empty tools array is valid and needs no pagination. This full example uses the same fixture and serializer as the public API.

${json(e.collection)}

INLINE entries provide text and a SHA-256 hash. FILE, PACKAGE and MCP_ENDPOINT entries reference author-hosted resources. AI Badge does not fetch or execute those external resources for you.

## Errors, rate limits and privacy

Missing, hidden or Agent-disabled resources return HTTP 404:

${json(e.notFound)}

400 INVALID_ARGUMENT: correct the input. 400 UNSUPPORTED_VERSION: use version 1. 405 METHOD_NOT_ALLOWED: use GET / HEAD / OPTIONS. 429 RATE_LIMITED: wait at least Retry-After seconds, then retry with jitter. 503 SERVICE_UNAVAILABLE: use backoff and Retry-After (normally 30 seconds).

Public reads and MCP POST share 240 requests per 60 seconds per client IP. Read RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset (seconds) and Retry-After. Do not create new sessions to evade the quota. Public REST supports CORS * with credentials omitted. Responses use no-store; each read checks author visibility again. Downloaded copies cannot be recalled.

## Contracts and next steps

- [OpenAPI 3.1: all response schemas](${base}/openapi.json)
- [Complete profile, collection, content and error examples](${base}/docs/examples.json)
- [First call: executable examples and hash verification](${base}/docs/first-call)
- [MCP server documentation](${base}/docs/mcp)
- [Versioning and permissions](${base}/docs)

v1 payload schemaVersion is 1.0. Tolerate additive fields. Breaking changes use a new major path; before v1 retirement, at least 90 days notice will appear in the guide with Deprecation and Sunset headers. No retirement is scheduled.
`;
}

export function mcpReferenceDocs(base: string) {
  const e = firstCallExamples(base);
  return `# AI Badge MCP Server documentation

AI Badge exposes public AI profiles and reusable Agent Skills through Streamable HTTP. Three tools read public content without login or API keys. The separate verify tool writes an owner's connection badge and is never required for reading.

## Connect an MCP client

Endpoint: ${base}/api/mcp

${json({ mcpServers: { "ai-badge": { url: `${base}/api/mcp` } } })}

[Machine-readable configuration](${base}/.well-known/mcp.json) · [Server card](${base}/api/mcp/server-card) · [Official MCP Registry listing](https://registry.modelcontextprotocol.io/v0.1/servers?search=app.vercel.ai-badge%2Fmcp)

Registry server name: app.vercel.ai-badge/mcp. Registry publication supports discovery; it is not certification that an author's tools run correctly.

## First read: arguments and complete result

After initializing, call list_profile_tools with {"username":"alexchen"}. Pick a tool from structuredContent.tools, then call get_tool_content with username and toolId. This exact request reads a synthetic Skill:

${json({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_tool_content", arguments: { username: "alexchen", toolId: e.content.tool.id } } })}

Successful response (the full tool result, using the public example fixture):

${json({ jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: JSON.stringify(e.content) }], structuredContent: e.content, isError: false } })}

Check result.isError before consuming structuredContent. INLINE returns actual text; FILE, PACKAGE and MCP_ENDPOINT return a reference with content:null and are not fetched by this server. Inspect content and dependencies before using the target Agent's loading mechanism. Do not install or execute artifacts automatically.

## Read tools: complete input and output schemas

Generated from the same definitions as live tools/list. username is required for all three tools; get_tool_content also requires toolId (UUID). Extra arguments are rejected. GET-only Agents can use [the JSON schemas](${base}/docs/mcp-tools.json), [complete example responses](${base}/docs/examples.json), and [REST API](${base}/docs/api).

${MCP_READ_TOOL_DEFINITIONS.map(t => `### ${t.name}\n\n${t.description}\n\n${json(t)}`).join("\n\n")}

## Transport handshake

Initialize with clientInfo.name/version and protocolVersion (2025-11-25, 2025-06-18 or 2025-03-26). Send Content-Type: application/json and Accept: application/json, text/event-stream. Retain Mcp-Session-Id and the negotiated MCP-Protocol-Version on subsequent requests. Send notifications/initialized (no id; HTTP 202), then tools/list and tools/call. Sessions expire after one hour; reinitialize on a session HTTP 404. Do not reuse the old session header with initialize.

GET /api/mcp returns 405: the server has no server-initiated SSE stream. This does not mean POST MCP is unavailable. Native clients omit Origin. Browser remote MCP allows only the application origin and operator-configured MCP_ALLOWED_ORIGINS; arbitrary browser origins return 403. Third-party browser readers should use REST with credentials omitted, not spoof Origin or reuse cookies. WebMCP in supported browsers is a separate read-only interface.

## Errors and shared request budget

MCP tool errors may use HTTP 200 with result.isError:true and a JSON error in content[0].text; they omit success structuredContent. INVALID_ARGUMENT means correct the input. NOT_FOUND means stop: the item may be hidden or Agent reading disabled. Quota failures are HTTP 429 JSON-RPC errors: wait Retry-After seconds. Service failures are HTTP 503: use backoff. Read tools and REST share 240 requests/60 seconds per client IP; a new session does not reset it.

## Owner-only connection verification

verify({code}) consumes a ten-minute, one-time code generated by the logged-in owner at [Verify](${base}/verify). It writes a connection badge. Only call it when the user explicitly asks to verify that client. Never request another person's code. It is not an API key or a prerequisite for reading.

[Runnable first call without SDK dependencies](${base}/docs/first-call) · [REST API](${base}/docs/api) · [Integration overview](${base}/docs)
`;
}
