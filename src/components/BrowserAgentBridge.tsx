"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { registerBrowserAgentTools, type BrowserModelContext } from "@/lib/browser-agent-tools";

export function BrowserAgentBridge() {
  const pathname = usePathname();
  useEffect(() => {
    if (!["/", "/docs", "/docs/api", "/docs/mcp", "/docs/first-call"].includes(pathname) && !/^\/u\/[a-zA-Z0-9_-]+$/.test(pathname)) return;
    const modelContext = (document as Document & { modelContext?: BrowserModelContext }).modelContext;
    if (!modelContext?.registerTool) return;
    const controller = new AbortController();
    registerBrowserAgentTools(modelContext, controller.signal).catch(() => controller.abort());
    return () => controller.abort();
  }, [pathname]);
  return null;
}
