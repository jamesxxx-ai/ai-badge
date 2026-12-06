import type { MetadataRoute } from "next";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 const base = await getDynamicAppBaseUrl();
 // Discover only site-owned pages; do not enumerate personal profiles without directory consent.
 return ["", "/docs", "/docs/api", "/docs/mcp", "/docs/first-call", "/privacy", "/verify", "/u/alexchen"].map(path => ({ url: `${base}${path}` }));
}
