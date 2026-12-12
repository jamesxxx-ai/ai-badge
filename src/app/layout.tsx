import type { Metadata } from "next";
import { BrowserAgentBridge } from "@/components/BrowserAgentBridge";
import { BRAND_NAME, BRAND_POSITIONING, BRAND_DESCRIPTION } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000")
  ),
  verification: { google: "9WBZSmKOt9xIzGmq5MuJcPA3FEnb4jVuWv_XalcyXxc" },
  title: `${BRAND_NAME} — ${BRAND_POSITIONING}`,
  description: BRAND_DESCRIPTION,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
        <link
          rel="service-desc"
          href="/openapi.json"
          type="application/vnd.oai.openapi+json"
        />
        <link rel="service-doc" href="/docs" />
        <link rel="describedby" href="/llms.txt" type="text/plain" />
        <link rel="ard" href="/.well-known/ard.json" type="application/json" />
      </head>
      <body className="here-theme min-h-screen antialiased">
        {children}
        <BrowserAgentBridge />
      </body>
    </html>
  );
}
