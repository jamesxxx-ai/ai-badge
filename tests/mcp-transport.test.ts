import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createMcpSessionToken, handleMcpJsonRpcMessage, MCP_SESSION_TTL_MS, resolveMcpSessionHeader } from "../src/lib/mcp-protocol";
import { signPayload } from "../src/lib/crypto";
import { doesClientMatchTool } from "../src/lib/verification";
const db = vi.hoisted(() => ({ findCodeWithRelations: vi.fn(), rateLimit: vi.fn().mockResolvedValue({ allowed: true }) }));
vi.mock("../src/lib/verification-prisma", () => ({ prismaVerificationStore: db }));
import { POST, GET, DELETE, OPTIONS } from "../src/app/api/mcp/route";
const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "codex-mcp-client", version: "1.0" } } };
function request(body: unknown, extra: Record<string, string> = {}) {
  return new NextRequest("https://badge.example/api/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...extra }, body: typeof body === "string" ? body : JSON.stringify(body) });
}
function token() { return createMcpSessionToken({ clientName: "codex-mcp-client", clientVersion: "1.0", protocolVersion: "2025-11-25" }); }
beforeEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe("MCP session boundaries", () => {
  it("requires an authentic, unexpired, purpose-scoped token", () => {
    const good = token(); const data = resolveMcpSessionHeader(good)!;
    expect(data.clientName).toBe("codex-mcp-client");
    expect(resolveMcpSessionHeader(good + "x")).toBeNull();
    expect(resolveMcpSessionHeader(good + ".extra")).toBeNull();
    expect(resolveMcpSessionHeader(signPayload({ ...data, iat: Date.now() - MCP_SESSION_TTL_MS }))).toBeNull();
    expect(resolveMcpSessionHeader(signPayload({ ...data, iat: Date.now() + 60_000 }))).toBeNull();
    expect(resolveMcpSessionHeader(signPayload({ ...data, purpose: "oauth" }))).toBeNull();
    expect(resolveMcpSessionHeader(signPayload({ ...data, clientName: 123 }))).toBeNull();
    expect(resolveMcpSessionHeader(data.sid)).toBeNull();
  });
  it("fails closed without a production signing secret", () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("APP_SECRET", "");
    expect(token).toThrow("APP_SECRET");
  });
  it("matches exact client names instead of substrings", () => {
    expect(doesClientMatchTool(" Cursor-VSCode ", ["cursor-vscode"])).toBe(true);
    expect(doesClientMatchTool("not-cursor-malware", ["cursor"])).toBe(false);
  });
  it("cannot use user-agent or _meta to bypass the handshake", async () => {
    const result = await handleMcpJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "verify", arguments: { code: "AAAA-BBBB" }, _meta: { clientInfo: { name: "cursor" } } } }, { store: db as never, session: null, userAgent: "cursor" });
    expect(result.response?.error).toBeDefined(); expect(db.findCodeWithRelations).not.toHaveBeenCalled();
  });
});
describe("Streamable HTTP", () => {
  it("initializes, lists tools, and accepts initialized notifications", async () => {
    const started = await POST(request(init)); expect(started.status).toBe(200);
    const session = started.headers.get("mcp-session-id")!; expect(resolveMcpSessionHeader(session)).not.toBeNull();
    const h = { "mcp-session-id": session, "mcp-protocol-version": "2025-11-25" };
    const ready = await POST(request({ jsonrpc: "2.0", method: "notifications/initialized" }, h));
    expect(ready.status).toBe(202); expect(await ready.text()).toBe("");
    const listed = await POST(request({ jsonrpc: "2.0", id: 2, method: "tools/list" }, h));
    expect((await listed.json()).result.tools[0].name).toBe("verify");
  });
  it.each([null, [], [init], { ...init, id: null }, { ...init, id: {} }, { ...init, params: [] }])("rejects malformed envelopes and batches: %j", async (body) => {
    expect((await POST(request(body))).status).toBe(400);
  });
  it("rejects malformed JSON and oversized payloads", async () => {
    expect((await POST(request("{"))).status).toBe(400);
    expect((await POST(request(" ".repeat(17000)))).status).toBe(413);
  });
  it("validates headers and browser origins", async () => {
    expect((await POST(request(init, { "content-type": "text/plain" }))).status).toBe(415);
    expect((await POST(request(init, { accept: "application/json" }))).status).toBe(406);
    expect((await POST(request(init, { origin: "https://untrusted.example" }))).status).toBe(403);
    expect((await POST(request(init, { "mcp-protocol-version": "bogus" }))).status).toBe(400);
    const valid = await POST(request(init, { origin: "https://badge.example" }));
    expect(valid.headers.get("access-control-allow-origin")).toBe("https://badge.example");
    expect((await OPTIONS(request(init, { origin: "https://untrusted.example" }))).status).toBe(403);
  });
  it("requires valid initialization parameters", async () => {
    const res = await POST(request({ ...init, params: { clientInfo: { name: 42 } } }));
    expect((await res.json()).error.code).toBe(-32602);
    expect(res.headers.get("mcp-session-id")).toBeNull();
  });
  it("requires sessions, rejects invalid ones, and enforces the negotiated protocol", async () => {
    const list = { jsonrpc: "2.0", id: 2, method: "tools/list" };
    expect((await POST(request(list))).status).toBe(400);
    expect((await POST(request(list, { "mcp-session-id": "invalid" }))).status).toBe(404);
    expect((await POST(request(list, { "mcp-session-id": token(), "mcp-protocol-version": "2025-03-26" }))).status).toBe(400);
  });
  it("never executes tools/call notifications or extra input fields", async () => {
    const h = { "mcp-session-id": token() };
    const call = { jsonrpc: "2.0", method: "tools/call", params: { name: "verify", arguments: { code: "AAAA-BBBB" } } };
    expect((await POST(request(call, h))).status).toBe(202);
    const invalid = await POST(request({ ...call, id: 4, params: { name: "verify", arguments: { code: "AAAA-BBBB", conversation: "do not accept" } } }, h));
    expect((await invalid.json()).error.code).toBe(-32602);
    expect(db.findCodeWithRelations).not.toHaveBeenCalled();
  });
  it("does not advertise a fake SSE stream or pretend to revoke signed sessions", async () => {
    expect((await GET(request(init))).status).toBe(405);
    expect((await DELETE(request(init))).status).toBe(405);
  });
});
