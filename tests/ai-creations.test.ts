import { describe, expect, it } from "vitest";
import { profilePatchSchema } from "../src/lib/profile-input";
import { aiCreationsSchema, readAiCreations } from "../src/lib/ai-creations-input";
import { creationExport, creationSlug, type AiCreation } from "../src/lib/ai-creations";

const item: AiCreation = {
  id: "fda5f658-e3be-47b5-ab01-273aa38b8d35", title: "研究助手", kind: "SKILL",
  description: '研究 "引用": 核实来源\n然后归纳', agents: ["Codex"],
  delivery: "INLINE", format: "MARKDOWN", trigger: "整理研究材料时", runtime: "支持 Agent Skills 的运行环境", inputs: "材料", outputs: "简报", dependencies: "无额外依赖",
  url: "", content: "先核实资料，再输出结论。", instructions: "按技能目录方式导入。", isPublic: true,
};

describe("AI creation sharing boundaries", () => {
  it("accepts link-only works and text-only templates without granting verification fields", () => {
    expect(aiCreationsSchema.safeParse([item]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, delivery: "PACKAGE", content: "", url: "https://github.com/example/skill" }]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, verified: true }]).success).toBe(false);
    expect(profilePatchSchema.safeParse({ selfProfile: { creations: [item] }, visibility: { showCreations: false } }).success).toBe(true);
  });
  it.each(["javascript:alert(1)", "data:text/html,test", "http://example.com", "https://127.0.0.1/a", "https://user:secret@example.com", "https://tools.internal/a"])("rejects unsafe public links: %s", url => {
    expect(aiCreationsSchema.safeParse([{ ...item, delivery: "PACKAGE", content: "", url }]).success).toBe(false);
  });
  it("rejects empty, oversized and ambiguous entries instead of silently dropping drafts", () => {
    for (const invalid of [{ title: " " }, { description: "" }, { content: " \n " }, { content: "x".repeat(30001) }, { agents: Array(9).fill("Codex") }]) {
      expect(aiCreationsSchema.safeParse([{ ...item, ...invalid }]).success).toBe(false);
    }
    expect(aiCreationsSchema.safeParse([item, item]).success).toBe(false);
    expect(aiCreationsSchema.safeParse(Array(21).fill(item)).success).toBe(false);
  });
  it("removes hidden bodies and links before serialization; the owner can still edit them", () => {
    const hidden = { ...item, id: "fda5f658-e3be-47b5-ab01-273aa38b8d36", isPublic: false, content: "PRIVATE-BODY", url: "" };
    const hiddenLink = { ...hidden, id: "fda5f658-e3be-47b5-ab01-273aa38b8d37", delivery: "PACKAGE" as const, content: "", url: "https://example.com/private" };
    const values = [item, hidden, hiddenLink];
    const publicItems = readAiCreations(values, true);
    expect(publicItems).toEqual([item]);
    expect(JSON.stringify(publicItems)).not.toContain("PRIVATE-BODY");
    expect(readAiCreations(values, false)).toEqual([]);
    expect(readAiCreations(values, false, true)).toEqual(values);
    expect(readAiCreations([{ ...item, url: "javascript:alert(1)" }], true)).toEqual([]);
    expect(readAiCreations(null, true)).toEqual([]);
  });
});

describe("portable creation exports", () => {
  it("creates a single-file Skill with safe YAML metadata and a valid directory name", () => {
    const exported = creationExport(item);
    expect(exported.filename).toBe("SKILL.md");
    expect(exported.text).toBe(`---\nname: skill-fda5f658\ndescription: ${JSON.stringify(item.description)}\n---\n\n${item.content}`);
    expect(creationSlug({ ...item, title: " /My -- Research: Agent! " })).toBe("my-research-agent");
    expect(creationSlug({ ...item, title: "a".repeat(80) })).toHaveLength(55);
  });
  it("preserves the original frontmatter and literal text instead of executing or rendering it", () => {
    const content = '---\nname: original\ndescription: Original skill\n---\n<script>alert(1)</script>\n$(echo test)';
    expect(creationExport({ ...item, content }).text).toBe(content);
    expect(creationExport({ ...item, kind: "PROMPT", format: "TEXT", content })).toEqual({ filename: "skill-fda5f658.txt", text: content });
  });
});


describe("Agent-ready contracts", () => {
  it("requires execution conditions and rejects retired categories", () => {
    for (const patch of [{ kind: "GROK_TEMPLATE" }, { kind: "KNOWLEDGE" }, { runtime: "" }, { trigger: "" }, { inputs: "" }, { outputs: "" }, { dependencies: "" }, { agents: [] }, { instructions: "" }]) {
      expect(aiCreationsSchema.safeParse([{ ...item, ...patch }]).success).toBe(false);
    }
  });
  it("requires real entry types and parseable workflow JSON", () => {
    expect(aiCreationsSchema.safeParse([{ ...item, url: "https://example.com/skill" }]).success).toBe(false);
    expect(aiCreationsSchema.safeParse([{ ...item, kind: "MCP" }]).success).toBe(false);
    expect(aiCreationsSchema.safeParse([{ ...item, kind: "MCP", delivery: "MCP_ENDPOINT", content: "", url: "https://example.com/mcp" }]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, kind: "WORKFLOW" }]).success).toBe(false);
    expect(aiCreationsSchema.safeParse([{ ...item, kind: "WORKFLOW", format: "JSON", content: "A tutorial" }]).success).toBe(false);
    expect(aiCreationsSchema.safeParse([{ ...item, kind: "WORKFLOW", format: "JSON", content: '{"nodes":[],"connections":{}}' }]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, delivery: "FILE", url: "https://example.com/skill.md" }]).success).toBe(false);
  });
});
