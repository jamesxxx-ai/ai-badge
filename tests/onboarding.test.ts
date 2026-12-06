import { describe, it, expect, afterEach, vi } from "vitest";
import { buildOAuthAuthorizeUrl, parseOAuthState } from "../src/lib/providers/oauth";
import { decryptSecret, encryptSecret, verifySignedPayload } from "../src/lib/crypto";
import { profilePatchSchema, deleteAccountSchema } from "../src/lib/profile-input";
import { isAdminUser } from "../src/lib/auth";
import { middleware } from "../src/middleware";
import { NextRequest } from "next/server";
afterEach(() => vi.unstubAllEnvs());
describe("GitHub login protections", () => {
  it("keeps PKCE verifier and user binding in an encrypted cookie, not the URL", () => {
    const flow = buildOAuthAuthorizeUrl({ provider: "github", userId: "owner-private-id" });
    const url = new URL(flow.authorizeUrl);
    expect(url.searchParams.get("scope")).toBe("");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.has("code_verifier")).toBe(false);
    const publicState = verifySignedPayload<Record<string, unknown>>(flow.signedState)!;
    expect(publicState.userId).toBeUndefined(); expect(publicState.codeVerifier).toBeUndefined();
    const parsed = parseOAuthState(flow.signedState, flow.privateState)!;
    expect(parsed.userId).toBe("owner-private-id"); expect(parsed.codeVerifier).toHaveLength(43);
    expect(decryptSecret(flow.privateState)).toContain(parsed.codeVerifier!);
  });
  it("rejects tampered, unrelated, and expired state cookies", () => {
    const first = buildOAuthAuthorizeUrl({ provider: "github" }), other = buildOAuthAuthorizeUrl({ provider: "github" });
    expect(parseOAuthState(first.signedState, other.privateState)).toBeNull();
    expect(parseOAuthState(first.signedState + "x", first.privateState)).toBeNull();
    expect(parseOAuthState(first.signedState, "invalid")).toBeNull();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 16 * 60 * 1000);
    expect(parseOAuthState(first.signedState, first.privateState)).toBeNull();
    vi.restoreAllMocks();
  });
  it("never grants admin by username", () => {
    vi.stubEnv("ADMIN_USERNAMES", "admin,alexchen"); vi.stubEnv("ADMIN_USER_IDS", "");
    expect(isAdminUser({ id: "ordinary", username: "admin", role: "USER" } as never)).toBe(false);
    vi.stubEnv("ADMIN_USER_IDS", "explicit-id");
    expect(isAdminUser({ id: "explicit-id", username: "someone", role: "USER" } as never)).toBe(true);
  });
  it("requires a production encryption key", () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("TOKEN_ENCRYPTION_KEY", "");
    expect(() => encryptSecret("test-token")).toThrow("TOKEN_ENCRYPTION_KEY");
  });
});
describe("Account write boundaries", () => {
  it.each([null, { role: "ADMIN" }, { displayName: "" }, { visibility: { showToolsWall: "true" } }, { avatarUrl: "http://127.0.0.1:1234/private" }, { selfProfile: { productLinks: [{ name: "bad", url: "javascript:alert(1)" }] } }])("rejects invalid or privileged profile input: %j", body => {
    expect(profilePatchSchema.safeParse(body).success).toBe(false);
  });
  it("accepts optional valid profile fields and requires deletion confirmation", () => {
    expect(profilePatchSchema.safeParse({ displayName: "Builder", visibility: { showToolsWall: false }, selfProfile: { bio: "Hello", productLinks: [{ name: "Project", url: "https://example.com" }] } }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
  });
  it("requires matching Origin for cookie-authenticated writes, without blocking native MCP", () => {
    vi.stubEnv("PUBLIC_PREVIEW", "false"); vi.stubEnv("DATABASE_URL", "postgresql://test"); vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://badge.example");
    const write = (path: string, origin?: string) => new NextRequest(`https://badge.example${path}`, { method: "POST", headers: origin ? { origin } : {} });
    expect(middleware(write("/api/me/tools/verify-code")).status).toBe(403);
    expect(middleware(write("/api/me/tools", "https://evil.example")).status).toBe(403);
    expect(middleware(write("/api/me/tools", "https://badge.example")).status).toBe(200);
    expect(middleware(write("/api/mcp")).status).toBe(200);
  });
});
