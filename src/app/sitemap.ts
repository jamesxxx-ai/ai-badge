import { prisma } from "@/lib/db";
import { isPublicPreview } from "@/lib/deployment-mode";
import type { MetadataRoute } from "next";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 const base = await getDynamicAppBaseUrl();
 // Discover only site-owned pages; do not enumerate personal profiles without directory consent.
 const own = ["", "/for-agents", "/docs", "/docs/api", "/docs/mcp", "/docs/first-call", "/docs/people", "/u/alexchen/score", "/privacy", "/verify", "/u/alexchen"].map(path => ({ url: `${base}${path}` }));
 const profiles = isPublicPreview() ? [] : await prisma.profileSearchIndex.findMany({
   where: { user: { visibilitySetting: { is: { discoverable: true, allowAgentRead: true } } } },
   select: { username: true, updatedAt: true, user: { select: { visibilitySetting: { select: { showDiscoverScore: true } } } } },
   orderBy: { username: "asc" }, take: 1000,
 });
 return [...own, ...profiles.flatMap(p => [{ url: `${base}/u/${encodeURIComponent(p.username)}`, lastModified: p.updatedAt }, ...(p.user.visibilitySetting?.showDiscoverScore ? [{ url: `${base}/u/${encodeURIComponent(p.username)}/score`, lastModified: p.updatedAt }] : [])])];
}
