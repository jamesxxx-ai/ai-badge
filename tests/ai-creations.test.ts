import { describe, expect, it } from "vitest";
import { profilePatchSchema } from "../src/lib/profile-input";
import { aiCreationsSchema, readAiCreations } from "../src/lib/ai-creations-input";
import { creationExport, creationSlug, type AiCreation } from "../src/lib/ai-creations";

const item: AiCreation = {
  id: "fda5f658-e3be-47b5-ab01-273aa38b8d35", title: "研究助手", kind: "SKILL",
  description: '研究 "引用": 核实来源\n然后归纳', agents: ["Codex"],
  url: "", content: "先核实资料，再输出结论。", instructions: "按技能目录方式导入。", isPublic: true,
};

describe("AI creation sharing boundaries", () => {
  it("accepts link-only works and text-only templates without granting verification fields", () => {
    expect(aiCreationsSchema.safeParse([item]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, content: "", url: "https://github.com/example/skill" }]).success).toBe(true);
    expect(aiCreationsSchema.safeParse([{ ...item, verified: true }]).success).toBe(false);
    expect(profilePatchSchema.safeParse({ selfProfile: { creations: [item] }, visibility: { showCreations: false } }).success).toBe(true);
  });
  it.each(["javascript:alert(1)", "data:text/html,test", "http://example.com", "https://127.0.0.1/a", "https://user:secret@example.com", "https://tools.internal/a"])("rejects unsafe public links: %s", url => {
    expect(aiCreationsSchema.safeParse([{ ...item, url }]).success).toBe(false);
  });
  it("rejects empty, oversized and ambiguous entries instead of silently dropping drafts", () => {
    for (const invalid of [{ title: " " }, { description: "" }, { content: " \n " }, { content: "x".repeat(30001) }, { agents: Array(9).fill("Codex") }]) {
      expect(aiCreationsSchema.safeParse([{ ...item, ...invalid }]).success).toBe(false);
    }
    expect(aiCreationsSchema.safeParse([item, item]).success).toBe(false);
    expect(aiCreationsSchema.safeParse(Array(21).fill(item)).success).toBe(false);
  });
  it("removes hidden bodies and links before serialization; the owner can still edit them", () => {
    const hidden = { ...item, id: "fda5f658-e3be-47b5-ab01-273aa38b8d36", isPublic: false, content: "PRIVATE-BODY", url: "https://example.com/private" };
    const values = [item, hidden];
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
    expect(creationExport({ ...item, kind: "GROK_TEMPLATE", content })).toEqual({ filename: "skill-fda5f658.txt", text: content });
  });
});
