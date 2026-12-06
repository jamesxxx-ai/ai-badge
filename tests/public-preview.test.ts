import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import { isPublicPreview } from "../src/lib/deployment-mode";
import { loadPublicProfileByUsername } from "../src/lib/profile-loader";

afterEach(() => vi.unstubAllEnvs());

describe("public preview deployment without a database", () => {
  it("loads only the synthetic example without querying Prisma", async () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(isPublicPreview()).toBe(true);
    const profile = await loadPublicProfileByUsername("alexchen");
    expect(profile?.user.id).toBe("public-demo");
    expect(profile?.github?.isOAuthVerified).toBe(false);
    expect(profile?.activity.heatmap.weeks.flat().length).toBeGreaterThan(350);
    expect(await loadPublicProfileByUsername("someone-else")).toBeNull();
  });

  it("blocks all account and verification APIs even if dev login was accidentally enabled", async () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("ENABLE_DEV_AUTH", "true");
    for (const path of ["/api/auth/dev-login", "/api/me", "/api/mcp", "/api/cron/refresh", "/api/admin"]) {
      const response = middleware(new NextRequest(`https://example.com${path}`));
      expect(response.status).toBe(503);
      expect((await response.json()).code).toBe("PREVIEW_MODE");
    }
    expect(middleware(new NextRequest("https://example.com/admin")).status).toBe(404);
    expect(middleware(new NextRequest("https://example.com/dashboard")).headers.get("location")).toBe("https://example.com/try");
  });

  it("exposes only read-only synthetic Agent resources in preview", () => {
    vi.stubEnv("PUBLIC_PREVIEW", "true");
    expect(middleware(new NextRequest("https://example.com/api/u/alexchen/agent.json")).status).toBe(200);
    expect(middleware(new NextRequest("https://example.com/api/u/alexchen/agent.json", { method: "POST" })).status).toBe(503);
    expect(middleware(new NextRequest("https://example.com/api/u/real-user/agent.json")).status).toBe(503);
  });

  it("leaves database-backed mode available and allows an explicit preview override", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://localhost/unused-test");
    vi.stubEnv("PUBLIC_PREVIEW", "false");
    expect(isPublicPreview()).toBe(false);
    expect(middleware(new NextRequest("https://example.com/api/me")).headers.get("x-middleware-next")).toBe("1");
    vi.stubEnv("PUBLIC_PREVIEW", "true");
    expect(isPublicPreview()).toBe(true);
  });
});
