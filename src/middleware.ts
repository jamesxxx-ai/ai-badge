import { NextRequest, NextResponse } from "next/server";
import { isPublicPreview } from "./lib/deployment-mode";

export function middleware(request: NextRequest) {
  if (!isPublicPreview()) return NextResponse.next();
  const path = request.nextUrl.pathname;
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
