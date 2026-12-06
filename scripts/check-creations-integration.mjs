import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { prisma as db } from "../src/lib/db.ts";
import { loadPublicProfileByUsername } from "../src/lib/profile-loader.ts";
const cfg = JSON.parse(await readFile(".data/mcp-test-runtime.json", "utf8"));
assert.match(cfg.origin, /^http:\/\/127\.0\.0\.1:/);
const api = (body, cookie = cfg.cookie) => fetch(cfg.origin + "/api/me", {
  method: "PATCH", headers: { cookie, origin: cfg.origin, "content-type": "application/json" }, body: JSON.stringify(body),
});
const getOwner = async () => (await (await fetch(cfg.origin + "/api/me", { headers: { cookie: cfg.cookie } })).json()).profile;
const first = { delivery: "INLINE", format: "MARKDOWN", trigger: "整理材料时", runtime: "Agent Skills", inputs: "材料", outputs: "简报", dependencies: "无额外依赖", id: randomUUID(), title: "公开研究 Skill", kind: "SKILL", description: "整理证据与引用", agents: ["Codex"], url: "", content: "PUBLIC-CREATION-CONTENT", instructions: "下载并导入技能目录", isPublic: true };
const second = { ...first, id: randomUUID(), title: "私人 Grok 草稿", kind: "PROMPT", delivery: "FILE", content: "", instructions: "PRIVATE-CREATION-CONTENT", url: "https://example.com/private-creation", isPublic: false };
let stranger;
try {
  assert.equal((await api({ selfProfile: { creations: [first, second] } }, "")).status, 401);
  assert.equal((await fetch(cfg.origin + "/api/me", { method: "PATCH", headers: { cookie: cfg.cookie, origin: "https://evil.example", "content-type": "application/json" }, body: JSON.stringify({ selfProfile: { creations: [first] } }) })).status, 403);
  assert.equal((await api({ selfProfile: { creations: [first, second] } })).status, 200);
  assert.deepEqual((await getOwner()).selfReported.creations, [first, second]);
  const manifestResponse = await fetch(cfg.origin + "/api/u/mcp-integration/agent.json");
  assert.equal(manifestResponse.status, 200);
  assert.equal(manifestResponse.headers.get("cache-control"), "no-store");
  const manifest = await manifestResponse.json();
  assert.equal(manifest.tools.length, 1);
  assert.equal(manifest.tools[0].verification.runtimeTested, false);
  const contentUrl = manifest.tools[0].entry.url;
  const contentResponse = await fetch(contentUrl);
  assert.equal(contentResponse.status, 200);
  assert.match(contentResponse.headers.get("content-type"), /text\/plain/);
  const content = await contentResponse.text();
  assert.ok(content.includes(first.content));
  assert.equal(createHash("sha256").update(content).digest("hex"), manifest.tools[0].entry.sha256);
  assert.equal((await fetch(cfg.origin + `/api/u/mcp-integration/creations/${second.id}/content`)).status, 404);
  assert.equal((await api({ visibility: { allowAgentRead: false } })).status, 200);
  assert.equal((await fetch(cfg.origin + "/api/u/mcp-integration/agent.json")).status, 404);
  assert.equal((await fetch(contentUrl)).status, 404);
  assert.equal((await api({ visibility: { allowAgentRead: true } })).status, 200);
  console.log("PASS Agent discovers the manifest and fetches exact content; private items and disabled reading cannot be fetched");
  console.log("PASS authenticated save persists both public and private creations; anonymous and cross-origin writes fail");

  const profile = await loadPublicProfileByUsername("mcp-integration");
  assert.deepEqual(profile.selfReported.creations, [first]);
  const html = await (await fetch(cfg.origin + "/u/mcp-integration")).text();
  assert.ok(html.includes("PUBLIC-CREATION-CONTENT"));
  assert.ok(!html.includes("PRIVATE-CREATION-CONTENT"));
  assert.ok(!html.includes("private-creation"));
  assert.equal((await api({ visibility: { showCreations: false } })).status, 200);
  assert.deepEqual((await loadPublicProfileByUsername("mcp-integration")).selfReported.creations, []);
  assert.ok(!(await (await fetch(cfg.origin + "/u/mcp-integration")).text()).includes("PUBLIC-CREATION-CONTENT"));
  assert.equal((await getOwner()).selfReported.creations.length, 2);
  assert.equal((await (await fetch(cfg.origin + "/api/u/mcp-integration/agent.json")).json()).tools.length, 0);
  assert.equal((await fetch(contentUrl)).status, 404);
  console.log("PASS per-item and whole-section hiding remove bodies and links from anonymous HTML and serialized data");

  assert.equal((await api({ displayName: "Must not save", selfProfile: { creations: [{ ...first, url: "javascript:alert(1)" }] } })).status, 400);
  assert.notEqual((await getOwner()).user.displayName, "Must not save");
  assert.equal((await getOwner()).selfReported.creations.length, 2);
  assert.equal((await api({ selfProfile: { bio: "Other edits preserve creations" } })).status, 200);
  assert.deepEqual((await getOwner()).selfReported.creations, [first, second]);
  assert.equal((await api({ selfProfile: { creations: [second, { ...first, title: "更新后的作品" }] } })).status, 200);
  assert.deepEqual((await getOwner()).selfReported.creations.map(item => item.id), [second.id, first.id]);
  console.log("PASS invalid edits are atomic; unrelated profile edits preserve creations; edit and reorder persist");

  stranger = await db.user.create({ data: { username: `creation-other-${Date.now()}`, displayName: "Other owner" } });
  const token = randomBytes(32).toString("hex");
  await db.userSession.create({ data: { userId: stranger.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 3600000) } });
  assert.equal((await api({ userId: cfg.userId, selfProfile: { creations: [] } }, `aibadge_session=${token}`)).status, 400);
  assert.equal((await api({ selfProfile: { creations: [first] } }, `aibadge_session=${token}`)).status, 200);
  assert.equal((await getOwner()).selfReported.creations.length, 2);
  assert.equal((await db.selfProfile.findUniqueOrThrow({ where: { userId: stranger.id } })).creationsJson.length, 1);
  console.log("PASS writes use the logged-in owner's identity even when creation IDs are reused by another user");

  assert.equal((await api({ selfProfile: { creations: [] }, visibility: { showCreations: true } })).status, 200);
  assert.deepEqual((await getOwner()).selfReported.creations, []);
  assert.ok(!(await (await fetch(cfg.origin + "/u/mcp-integration")).text()).includes("我构建的 Agent 工具"));
  console.log("PASS deleting the last creation removes the public section after reload");
} finally {
  if (stranger) await db.user.delete({ where: { id: stranger.id } });
  await db.$disconnect();
}
