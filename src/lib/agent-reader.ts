import { z } from "zod";
import { loadPublicProfileByUsername } from "./profile-loader";
import { buildAgentManifest } from "./agent-manifest";
import { creationExport } from "./ai-creations";

export const usernameSchema = z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/);
export class AgentReadError extends Error {
  constructor(public status: 400 | 404 | 429 | 503, public code: string, message: string) { super(message); }
}
export async function agentProfile(username: string) {
  if (!usernameSchema.safeParse(username).success) throw new AgentReadError(400, "INVALID_ARGUMENT", "Use the username from the public profile URL.");
  const profile = await loadPublicProfileByUsername(username);
  // Never use the owner bypass for machine reads, even with an authenticated cookie.
  if (!profile || !profile.visibility.allowAgentRead) throw new AgentReadError(404, "NOT_FOUND", "Profile unavailable or Agent reading disabled.");
  return profile;
}
export async function readAgentCollection(username: string, base: string, toolId?: string) {
  if (toolId && !z.uuid().safeParse(toolId).success) throw new AgentReadError(400, "INVALID_ARGUMENT", "Tool ID must be a UUID from the collection.");
  const profile = await agentProfile(username);
  const items = toolId ? profile.selfReported.creations.filter(item => item.id === toolId) : profile.selfReported.creations;
  if (toolId && !items.length) throw new AgentReadError(404, "NOT_FOUND", "Tool unavailable.");
  return buildAgentManifest(profile.user.username, items, base, profile.user.id === "public-demo");
}
export async function readAgentContent(username: string, id: string, base: string) {
  if (!z.uuid().safeParse(id).success) throw new AgentReadError(400, "INVALID_ARGUMENT", "Tool ID must be a UUID from the collection.");
  const profile = await agentProfile(username);
  const item = profile.selfReported.creations.find(item => item.id === id);
  if (!item) throw new AgentReadError(404, "NOT_FOUND", "Tool unavailable.");
  const tool = buildAgentManifest(profile.user.username, [item], base, profile.user.id === "public-demo").tools[0];
  return { tool, content: item.delivery === "INLINE" ? creationExport(item).text : null };
}
export async function readAgentProfile(username: string, base: string) {
  const p = await agentProfile(username);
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
export function agentErrorResponse(error: unknown) {
  const e = error instanceof AgentReadError ? error : new AgentReadError(503, "SERVICE_UNAVAILABLE", "Service unavailable; retry later.");
  return Response.json({ error: e.message, code: e.code, docs: "/docs" }, { status: e.status, headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", ...(e.status === 503 ? { "Retry-After": "30" } : {}) } });
}
