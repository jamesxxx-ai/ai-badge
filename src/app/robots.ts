import type { MetadataRoute } from "next";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export default async function robots(): Promise<MetadataRoute.Robots> {
 const base = await getDynamicAppBaseUrl();
 return { rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/admin", "/api/me", "/api/auth", "/api/admin", "/api/cron"] }, sitemap: `${base}/sitemap.xml` };
}
