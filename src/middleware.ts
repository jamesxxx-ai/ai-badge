import { NextRequest, NextResponse } from "next/server";
import { isPublicPreview } from "./lib/deployment-mode";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!isPublicPreview()) {
    const cookieMutation = /^\/api\/(me|admin)(\/|$)/.test(path) || ["/api/auth/logout", "/api/auth/dev-login"].includes(path);
    if (cookieMutation && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      const expectedOrigin = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin : request.nextUrl.origin;
      if (request.headers.get("origin") !== expectedOrigin) {
        return NextResponse.json({ error: "请求来源无效，请刷新页面后重试。" }, { status: 403 });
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
    { error: "当前为公开体验版，账号绑定与 MCP 验证尚未开放。", code: "PREVIEW_MODE" },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

export const config = { matcher: ["/api/:path*", "/dashboard", "/admin"] };
