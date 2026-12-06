import type { Metadata } from "next";
import { BrowserAgentBridge } from "@/components/BrowserAgentBridge";
import "./globals.css";

export const metadata: Metadata = {
  verification: { google: "9WBZSmKOt9xIzGmq5MuJcPA3FEnb4jVuWv_XalcyXxc" },
  title: "AI Badge — 让别人的 AI agent 找到你、信任你、雇你",
  description:
    "AI Badge 是 agent 时代的个人名片。自主公开技能、可复用作品和服务，让 Agent 按需求发现你，并读取带来源与时间的核验信息。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <head>
        <link rel="service-desc" href="/openapi.json" type="application/vnd.oai.openapi+json" />
        <link rel="service-doc" href="/docs" />
        <link rel="describedby" href="/llms.txt" type="text/plain" />
        <link rel="ard" href="/.well-known/ard.json" type="application/json" />
      </head>
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
        <BrowserAgentBridge />
      </body>
    </html>
  );
}
