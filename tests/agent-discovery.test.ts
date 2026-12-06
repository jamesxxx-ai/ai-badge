import { describe, expect, it, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import { prefersMarkdown } from "../src/lib/markdown-negotiation";
import { agentOpenApi } from "../src/lib/agent-openapi";
import { ardCatalog, apiCatalog } from "../src/lib/agent-discovery";
import { createDemoProfile } from "../src/lib/demo-profile";
const loader = vi.hoisted(() => ({ loadPublicProfileByUsername: vi.fn(), loadAgentArtifacts: vi.fn() }));
vi.mock("../src/lib/agent-artifacts", () => ({loadAgentArtifacts:loader.loadAgentArtifacts}));
vi.mock("../src/lib/profile-loader", () => loader);
import { readAgentProfile, readAgentContent, readAgentCollection } from "../src/lib/agent-reader";
import { callAgentReadTool } from "../src/lib/mcp-agent-tools";
const base = "https://badge.example";
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("Agent discovery and negotiation", () => {
 it("respects explicit accept quality and does not redirect ordinary browsers", () => {
  expect(prefersMarkdown("text/markdown")).toBe(true);
  expect(prefersMarkdown("text/markdown;q=0, text/html")).toBe(false);
  expect(prefersMarkdown("text/markdown;q=0.5,text/html;q=0.9")).toBe(false);
  expect(prefersMarkdown("text/html,*/*")).toBe(false);
  expect(prefersMarkdown("*/*")).toBe(false);
  const md = middleware(new NextRequest(base + "/u/alexchen", { headers: { accept: "text/markdown" } }));
  expect(md.headers.get("x-middleware-rewrite")).toBe(base + "/u/alexchen/agent.md");
  expect(md.headers.get("vary")).toContain("Accept");
  expect(md.headers.get("link")).toContain('rel="service-desc"');
  const html = middleware(new NextRequest(base + "/"));
  expect(html.headers.get("x-middleware-rewrite")).toBeNull();
 });
 it("keeps private preview APIs closed while exposing read discovery", () => {
  vi.stubEnv("PUBLIC_PREVIEW", "true");
  for (const path of ["/api", "/api/mcp/server-card", "/api/u/alexchen/profile.json"]) expect(middleware(new NextRequest(base + path)).status).toBe(200);
  for (const path of ["/api/me", "/api/mcp", "/api/u/other/profile.json"]) expect(middleware(new NextRequest(base + path)).status).toBe(503);
  expect(middleware(new NextRequest(base + "/dashboard")).status).toBe(307);
 });
 it("publishes only bounded read operations with unique IDs and typed responses", () => {
  const spec = agentOpenApi(base);
  const ops = Object.values(spec.paths).map(path => path.get);
  expect(new Set(ops.map(op => op.operationId)).size).toBe(ops.length);
  expect(Object.values(spec.paths).every(path => Object.keys(path).join() === "get")).toBe(true);
  expect(spec.servers[0].url).toBe(base);
  expect(spec.components.schemas.Collection.properties.tools.maxItems).toBe(20);
  for (const entry of ardCatalog(base).entries) { expect(entry.identifier).toMatch(/^urn:air:badge.example:/); expect(entry.url).toMatch(/^https:\/\/badge.example\//); expect(entry).not.toHaveProperty("data"); }
  expect(apiCatalog(base).linkset[0]["service-desc"][0].href).toBe(base + "/openapi.json");
 });
});

describe("shared Agent read permissions", () => {
 it("denies all read helpers and MCP tools when Agent reading is disabled", async () => {
  const p = createDemoProfile(); p.visibility.allowAgentRead = false;
  loader.loadPublicProfileByUsername.mockResolvedValue(p);
  loader.loadAgentArtifacts.mockResolvedValue(null);
  await expect(readAgentProfile("alexchen", base)).rejects.toMatchObject({ status: 404 });
  await expect(readAgentCollection("alexchen", base)).rejects.toMatchObject({ status: 404 });
  await expect(readAgentContent("alexchen", p.selfReported.creations[0].id, base)).rejects.toMatchObject({ status: 404 });
  const result = await callAgentReadTool("get_profile", { username: "alexchen" }, base);
  expect(result.isError).toBe(true); expect(result.structuredContent).toBeUndefined(); expect(JSON.parse(result.content[0].text)).toMatchObject({ code: "NOT_FOUND" });
  expect(JSON.stringify(result)).not.toContain(p.selfReported.creations[0].content);
 });
 it("exports an explicit profile projection without account internals", async () => {
  const demo = createDemoProfile();
  loader.loadPublicProfileByUsername.mockResolvedValue(demo);
  loader.loadAgentArtifacts.mockResolvedValue({user:demo.user,items:demo.selfReported.creations,evidence:{}});
  const p = await readAgentProfile("alexchen", base);
  expect(p.isDemo).toBe(true); expect(p.tools.tools).toHaveLength(2);
  expect(p).not.toHaveProperty("user"); expect(p).not.toHaveProperty("visibility"); expect(p).not.toHaveProperty("role");
  expect(loader.loadPublicProfileByUsername).toHaveBeenCalledWith("alexchen");
  const artifact = await readAgentContent("alexchen", p.tools.tools[0].id, base);
  expect(artifact.content).toMatch(/^---\nname:/);
 });
 it("rejects URL arguments and extra permissions without calling storage", async () => {
  const result = await callAgentReadTool("get_tool_content", { username: "https://internal.example", toolId: "x", bypass: true }, base);
  expect(result.isError).toBe(true); expect(result.structuredContent).toBeUndefined(); expect(JSON.parse(result.content[0].text)).toMatchObject({ code: "INVALID_ARGUMENT" });
  expect(loader.loadPublicProfileByUsername).not.toHaveBeenCalled();
 });
});
