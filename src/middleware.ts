import { NextRequest, NextResponse } from "next/server";
import { isPublicPreview } from "./lib/deployment-mode";
import { prefersMarkdown } from "./lib/markdown-negotiation";
import { canonicalRedirect } from "./lib/canonical-redirect";

export function middleware(request: NextRequest) {
  const canonical = canonicalRedirect(request, process.env.NEXT_PUBLIC_APP_URL);
  if (canonical) {
    const response = NextResponse.redirect(canonical, 307);
    response.headers.set("Vary", "Accept");
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const path = request.nextUrl.pathname;
  if (["GET", "HEAD"].includes(request.method) && !path.startsWith("/api") && path !== "/dashboard" && path !== "/admin") {
    let target: string | undefined;
    if (path === "/") target = "/index.md";
    else if (path === "/docs" || path === "/for-agents") target = "/docs.md";
    else if (["/docs/api", "/docs/mcp", "/docs/first-call", "/docs/people"].includes(path)) target = `${path}.md`;
    else if (/^\/u\/[a-zA-Z0-9_-]+$/.test(path)) target = `${path}/agent.md`;
    const response = target && prefersMarkdown(request.headers.get("accept"))
      ? NextResponse.rewrite(new URL(target, request.url)) : NextResponse.next();
    response.headers.set("Vary", "Accept");
    response.headers.set("Link", `</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json", </docs>; rel="service-doc", </llms.txt>; rel="describedby", </sitemap.xml>; rel="sitemap", </.well-known/ard.json>; rel="ard"${target ? `, <${target}>; rel="alternate"; type="text/markdown"` : ""}`);
    return response;
  }
  if (["GET", "HEAD", "OPTIONS"].includes(request.method) && ["/api", "/api/v1", "/api/mcp/server-card", "/api/people", "/api/v1/people"].includes(path)) return NextResponse.next();
  // Preview exposes only the synthetic example's read-only artifacts.
  if (["GET", "HEAD", "OPTIONS"].includes(request.method) && /^\/api\/(?:v1\/)?u\/alexchen\/((?:agent|profile)\.json|creations\/[a-f0-9-]{36}\/content)$/.test(path)) return NextResponse.next();
  if (!isPublicPreview()) {
    const cookieMutation = /^\/api\/(me|admin)(\/|$)/.test(path) || ["/api/auth/logout", "/api/auth/dev-login"].includes(path);
    if (cookieMutation && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      const expectedOrigin = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin : request.nextUrl.origin;
      if (request.headers.get("origin") !== expectedOrigin) {
        return NextResponse.json({ error: "Invalid request origin. Refresh the page and try again." }, { status: 403 });
      }
    }
    return NextResponse.next();
  }
  if (path === "/dashboard") {
    return NextResponse.redirect(new URL("/try", request.url));
  }
  if (path === "/admin") {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.json(
    { error: "This public preview does not enable account connections or MCP verification.", code: "PREVIEW_MODE" },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

export const config = { matcher: ["/api/:path*", "/dashboard", "/admin", "/login", "/verify", "/try", "/privacy", "/", "/docs/:path*", "/for-agents", "/u/:path*"] };
