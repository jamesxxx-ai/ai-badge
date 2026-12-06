import type { Metadata } from "next";
import { BrowserAgentBridge } from "@/components/BrowserAgentBridge";
import "./globals.css";

export const metadata: Metadata = {
  verification: { google: "9WBZSmKOt9xIzGmq5MuJcPA3FEnb4jVuWv_XalcyXxc" },
  title: "AI Badge — 给 AI 从业者和重度用户的可验证个人展示墙",
  description:
    "展示你真实用过的 AI 工具（MCP 握手点亮）、GitHub 与 Hugging Face AI 贡献及综合活跃度。每项数据透明标注已验证、半验证或自述。",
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
