import { describe, it, expect, vi, afterEach } from "vitest";
import { browserAgentTools, registerBrowserAgentTools } from "../src/lib/browser-agent-tools";
const store = vi.hoisted(() => ({ rateLimit: vi.fn() }));
vi.mock("../src/lib/verification-prisma", () => ({ prismaVerificationStore: store }));
import { publicRead, publicReadOptions } from "../src/lib/public-read-http";
import { publicReadKey } from "../src/lib/public-read-limit";
import { mcpCard } from "../src/lib/agent-discovery";
import { agentOpenApi } from "../src/lib/agent-openapi";
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
function production() { vi.stubEnv("DATABASE_URL", "isolated-test"); vi.stubEnv("PUBLIC_PREVIEW", "false"); vi.stubEnv("APP_SECRET", "test-secret-for-hmac"); }
const req = (headers = {}) => new Request("https://badge.example/api/v1", { headers });
const allowed = () => store.rateLimit.mockResolvedValue({ allowed: true, remaining: 239, retryAfterSec: 0, resetAtMs: Date.now() + 30_000 });
describe("public read reliability", () => {
  it("never trusts spoofable IP headers outside Vercel, and stores only HMAC keys", () => {
    production(); vi.stubEnv("VERCEL", "");
    expect(publicReadKey(req({ "x-forwarded-for": "1.1.1.1" }))).toBe(publicReadKey(req({ "x-forwarded-for": "8.8.8.8" })));
    vi.stubEnv("VERCEL", "1");
    expect(publicReadKey(req({ "x-forwarded-for": "1.1.1.1" }))).not.toBe(publicReadKey(req({ "x-forwarded-for": "8.8.8.8" })));
    expect(publicReadKey(req({ "x-forwarded-for": "1.1.1.1" }))).toMatch(/^public-read:[a-f0-9]{64}$/);
  });
  it("enforces a rejected shared quota before invoking the read", async () => {
    production(); store.rateLimit.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSec: 12, resetAtMs: Date.now() + 12_000 });
    const read = vi.fn(); const response = await publicRead(req(), read);
    expect(response.status).toBe(429); expect(response.headers.get("retry-after")).toBe("12"); expect((await response.json()).code).toBe("RATE_LIMITED"); expect(read).not.toHaveBeenCalled();
  });
  it("fails closed on storage failure, and returns retry advice without leaking internals", async () => {
    production(); store.rateLimit.mockRejectedValue(new Error("secret-db-url"));
    const read = vi.fn(); const response = await publicRead(req(), read);
    expect(response.status).toBe(503); expect(response.headers.get("retry-after")).toBe("30"); expect(await response.text()).not.toContain("secret-db-url"); expect(read).not.toHaveBeenCalled();
  });
  it("pins v1, rejects unsupported versions, and supports credential-free browser preflight", async () => {
    production(); allowed(); const read = vi.fn(async () => Response.json({ ok: true }));
    const invalid = await publicRead(req({ "AI-Badge-API-Version": "9" }), read); expect(invalid.status).toBe(400); expect(read).not.toHaveBeenCalled();
    const valid = await publicRead(req({ "AI-Badge-API-Version": "1" }), read); expect(valid.status).toBe(200); expect(valid.headers.get("ai-badge-api-version")).toBe("1"); expect(valid.headers.get("ratelimit-remaining")).toBe("239");
    const before = store.rateLimit.mock.calls.length; expect(publicReadOptions().headers.get("access-control-allow-headers")).toContain("AI-Badge-API-Version"); expect(store.rateLimit.mock.calls.length).toBe(before);
  });
  it("advertises pinned real paths and a connection card without stale tool listings", () => {
    expect(agentOpenApi("https://badge.example").paths).toHaveProperty("/api/v1/u/{username}/agent.json");
    const card=mcpCard("https://badge.example"); expect(card.$schema).toContain("/v1/server-card.schema.json"); expect(card).not.toHaveProperty("tools"); expect(card.remotes[0].protocolVersions).toContain("2025-11-25");
  });
});
describe("browser Agent reads", () => {
  it("validates arguments before any fetch", async () => {
    const fetcher=vi.fn();const tools=browserAgentTools(fetcher);
    for(const input of [{username:"../../api/me"},{username:"alexchen",cookie:"secret"},null]) expect(await tools[0].execute(input)).toHaveProperty("error.code","INVALID_ARGUMENT");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("never fetches author-provided external URLs or sends owner cookies", async () => {
    const fetcher=vi.fn().mockResolvedValue(Response.json({tools:[{entry:{type:"PACKAGE",url:"https://internal.example/secret"}}]}));
    const result=await browserAgentTools(fetcher)[2].execute({username:"alexchen",toolId:"b4c09561-a722-423f-9469-113f454ccfd1"});
    expect(result).toHaveProperty("content",null);expect(fetcher).toHaveBeenCalledTimes(1);expect(fetcher.mock.calls[0][1].credentials).toBe("omit");expect(fetcher.mock.calls[0][0]).toMatch(/^\/api\/v1\/u\/alexchen\/agent.json/);
  });
  it("rechecks permission for the body instead of returning cached page text", async () => {
    const fetcher=vi.fn().mockResolvedValueOnce(Response.json({tools:[{entry:{type:"INLINE",url:"https://internal.example/secret"}}]})).mockResolvedValueOnce(Response.json({code:"NOT_FOUND",error:"Unavailable"},{status:404}));
    const result=await browserAgentTools(fetcher)[2].execute({username:"alexchen",toolId:"b4c09561-a722-423f-9469-113f454ccfd1"});
    expect(result).toHaveProperty("error.code","NOT_FOUND");expect(fetcher.mock.calls[1][0]).toMatch(/^\/api\/v1\/u\/alexchen\/creations\//);
  });
  it("passes abort signals and surfaces retry time to the browser agent", async () => {
    const fetcher=vi.fn().mockResolvedValue(Response.json({code:"RATE_LIMITED",error:"Wait"},{status:429,headers:{"Retry-After":"7"}}));
    const controller=new AbortController();const result=await browserAgentTools(fetcher)[0].execute({username:"alexchen"},{signal:controller.signal});
    expect(result).toHaveProperty("error.retryAfterSeconds",7);expect(fetcher.mock.calls[0][1].signal).toBe(controller.signal);
  });
  it("registers real handlers with cleanup signals, and stops registering after abort", async () => {
    const controller=new AbortController();const registerTool=vi.fn(async (_tool: unknown, _options: unknown)=>{controller.abort();});const waitForToolsUntil=vi.fn();
    await registerBrowserAgentTools({registerTool,waitForToolsUntil},controller.signal,vi.fn());
    expect(registerTool).toHaveBeenCalledTimes(1);expect(registerTool.mock.calls[0][0]).toHaveProperty("execute");expect(waitForToolsUntil).toHaveBeenCalledTimes(1);
  });
});
