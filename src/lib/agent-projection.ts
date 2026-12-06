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
    github: p.github ? { url: p.github.profileUrl, stars: p.github.totalStars, aiRepos: p.github.aiReposCount, syncedAt: p.github.syncedAt } : null,
    huggingFace: p.huggingFace ? { url: p.huggingFace.profileUrl, models: p.huggingFace.modelsCount, datasets: p.huggingFace.datasetsCount, syncedAt: p.huggingFace.syncedAt } : null,
    activityScore: p.activity.visibleScore ? p.activity.scoreBreakdown.totalScore : null,
    tools: buildAgentManifest(p.user.username, p.selfReported.creations, base, p.user.id === "public-demo"),
    evidenceNote: "Profile statements and tool compatibility are author-declared. MCP badges record one client-reported connection, not official identity, subscription, skill or time spent. isDemo means synthetic data.",
  };
}
