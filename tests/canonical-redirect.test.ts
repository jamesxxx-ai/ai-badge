import { describe, expect, it, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { canonicalRedirect } from "../src/lib/canonical-redirect";
import { middleware } from "../src/middleware";

const primary = "https://heyhere.vercel.app";
const legacy = "https://ai-badge.vercel.app";
afterEach(() => vi.unstubAllEnvs());

describe("domain migration", () => {
  it.each(["/", "/login", "/dashboard", "/verify?connected=github", "/try", "/privacy", "/docs/first-call", "/u/alexchen/score", "/api/auth/oauth/github/start"])("moves old browser entry %s before host-bound cookies are set", path => {
    expect(canonicalRedirect(new Request(legacy + path), primary)?.href).toBe(primary + path);
  });
  it.each(["/api/mcp", "/api/v1/u/alexchen/agent.json", "/u/alexchen/agent.md", "/docs/api.md", "/.well-known/mcp-registry-auth", "/api/auth/oauth/github/callback?code=existing", "/u/alexchen/opengraph-image"])("keeps old protocol and callback URL %s", path => {
    expect(canonicalRedirect(new Request(legacy + path), primary)).toBeNull();
  });
  it("preserves Markdown negotiation, non-GET requests, and unrelated/preview hosts", () => {
    expect(canonicalRedirect(new Request(legacy + "/", { headers: { accept: "text/markdown" } }), primary)).toBeNull();
    expect(canonicalRedirect(new Request(legacy + "/u/alexchen", { method: "HEAD", headers: { accept: "text/markdown" } }), primary)).toBeNull();
    expect(canonicalRedirect(new Request(legacy + "/api/mcp", { method: "POST" }), primary)).toBeNull();
    expect(canonicalRedirect(new Request(primary), primary)).toBeNull();
    expect(canonicalRedirect(new Request("https://preview.example/login"), primary)).toBeNull();
    expect(canonicalRedirect(new Request(legacy), legacy)).toBeNull();
  });
  it("does not cache the negotiated redirect or weaken cookie-write Origin checks", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", primary);
    vi.stubEnv("PUBLIC_PREVIEW", "false");
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    const redirect = middleware(new NextRequest(legacy + "/login"));
    expect(redirect.status).toBe(307);
    expect(redirect.headers.get("location")).toBe(primary + "/login");
    expect(redirect.headers.get("vary")).toBe("Accept");
    expect(redirect.headers.get("cache-control")).toBe("no-store");
    for (const origin of [legacy, "https://evil.example"]) {
      expect(middleware(new NextRequest(primary + "/api/me", { method: "PATCH", headers: { origin } })).status).toBe(403);
    }
    expect(middleware(new NextRequest(primary + "/api/me", { method: "PATCH", headers: { origin: primary } })).status).toBe(200);
  });
});
