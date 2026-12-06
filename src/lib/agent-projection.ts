import { projectService } from "./services-input";
import { summarizeVerification } from "./verification-summary";
import { buildAgentManifest } from "./agent-manifest";
import type { PublicProfile } from "./profile-loader";
export function projectAgentProfile(p: PublicProfile, base: string) {
  // Explicit allowlist: no database IDs, roles, visibility records, sync errors or account internals.
  return {
    schemaVersion: "1.0", isDemo: p.user.id === "public-demo",
    username: p.user.username, displayName: p.user.displayName,
    profileUrl: `${base}/u/${encodeURIComponent(p.user.username)}`,
    selfReported: { bio: p.selfReported.bio, city: p.selfReported.city, specialties: p.selfReported.specialties, products: p.selfReported.productLinks },
    toolUsage: p.toolsWall.lights.map(t => ({ name: t.name, url: t.officialUrl, evidence: t.tier, lastVerifiedAt: t.lastVerifiedAt })),
    github: p.github ? { url: p.github.profileUrl, stars: p.github.totalStars, aiRepos: p.github.aiReposCount, syncedAt: p.github.syncedAt, verification: p.github.verification } : null,
    huggingFace: p.huggingFace ? { url: p.huggingFace.profileUrl, models: p.huggingFace.modelsCount, datasets: p.huggingFace.datasetsCount, syncedAt: p.huggingFace.syncedAt, verification: p.huggingFace.verification } : null,
    services: p.services.map(projectService),
    verification: summarizeVerification(p),
    socials: p.socials.map(s => ({ provider: s.provider, url: s.profileUrl, verification: s.verification,
      metrics: Object.fromEntries((s.provider === "X" ? ["followersCount", "followingCount", "postsCount"] : s.provider === "YOUTUBE" ? ["subscriberCount", "videoCount", "viewCount"] : []).flatMap(k => typeof s.metrics[k] === "number" && Number.isFinite(s.metrics[k]) ? [[k, s.metrics[k]]] : [])) })),
    activityScore: p.activity.visibleScore ? p.activity.scoreBreakdown.totalScore : null,
    tools: buildAgentManifest(p.user.username, p.selfReported.creations, base, p.user.id === "public-demo", p.creationEvidence),
    evidenceNote: "Profile statements and tool compatibility are author-declared. MCP badges record one client-reported connection, not official identity, subscription, skill or time spent. VERIFIED means OAuth identity proof with recent authorized API metrics. Ownership-only and stale data are separate. Services and prices are self-reported. isDemo means synthetic data.",
  };
}
