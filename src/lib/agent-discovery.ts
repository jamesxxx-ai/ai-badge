import { AGENT_VERSION } from "./agent-docs";
export function apiIndex(base: string, preview = false) {
  return { name: "AI Badge", version: AGENT_VERSION, docs: `${base}/docs`, openapi: `${base}/openapi.json`, mcp: `${base}/api/mcp`, example: `${base}/api/u/alexchen/agent.json`, authentication: "Public reads need no login; owner must enable Agent reading. Browser editing remains private.", mode: preview ? "synthetic-preview; MCP and account writes disabled" : "production" };
}
export function mcpCard(base: string) {
  return { name: "app.vercel.ai-badge/mcp", title: "AI Badge MCP", description: "Read opt-in public AI profiles and reusable tools; verify an owner-requested client connection.", version: AGENT_VERSION, serverUrl: `${base}/api/mcp`, remotes: [{ type: "streamable-http", url: `${base}/api/mcp` }], documentationUrl: `${base}/docs` };
}
export function ardCatalog(base: string) {
 const host = new URL(base).hostname;
 return { entries: [
  { identifier: `urn:air:${host}:mcp:ai-badge`, displayName: "AI Badge MCP", type: "application/mcp-server-card+json", url: `${base}/api/mcp/server-card`, description: "Read public profile tools and retrieve their content with MCP.", representativeQueries: ["List the Skills on this AI Badge profile", "Retrieve a tool from this user's profile"], capabilities: ["get_profile", "list_profile_tools", "get_tool_content", "verify"] },
  { identifier: `urn:air:${host}:api:public-reads`, displayName: "AI Badge Public Read API", type: "application/vnd.oai.openapi+json", url: `${base}/openapi.json`, description: "Anonymous REST reads with explicit visibility controls.", representativeQueries: ["Read this AI Badge profile without a browser", "Download an author's public Skill"] },
  { identifier: `urn:air:${host}:skill:use-ai-badge`, displayName: "Use AI Badge", type: "application/agent-skills+md", url: `${base}/skill.md`, description: "Instructions for selecting and retrieving reusable tools.", representativeQueries: ["How do I use an AI Badge tool", "Inspect the dependencies of this Skill"] },
 ] };
}
export function apiCatalog(base: string) {
 return { linkset: [{ anchor: `${base}/api`, "service-desc": [{ href: `${base}/openapi.json`, type: "application/vnd.oai.openapi+json" }], "service-doc": [{ href: `${base}/docs`, type: "text/html" }], "service-meta": [{ href: `${base}/auth.md`, type: "text/markdown" }] }] };
}
