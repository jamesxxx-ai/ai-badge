export const CREATION_KINDS = {
  SKILL: { label: "Skill", hint: "可复用的 Agent 技能与执行步骤" },
  GROK_TEMPLATE: { label: "Grok 模板", hint: "可复制到 Grok 使用的任务模板" },
  PROMPT: { label: "提示词模板", hint: "写作、研究、设计等可复用提示词" },
  AGENT: { label: "Agent 配置", hint: "角色设定、规则与工具配置" },
  WORKFLOW: { label: "工作流", hint: "可复现的步骤或可导入的工作流" },
  KNOWLEDGE: { label: "知识包", hint: "有来源的资料、术语与案例清单" },
  MCP: { label: "MCP 工具", hint: "自己开发的 MCP 服务与安装说明" },
} as const;

export type CreationKind = keyof typeof CREATION_KINDS;
export const MAX_CREATIONS = 20;
export const MAX_CREATION_CONTENT = 30000;

export interface AiCreation {
  id: string;
  title: string;
  kind: CreationKind;
  description: string;
  agents: string[];
  url: string;
  content: string;
  instructions: string;
  isPublic: boolean;
}

export function newAiCreation(kind: CreationKind = "SKILL"): AiCreation {
  return {
    id: crypto.randomUUID(), title: "", kind, description: "",
    agents: kind === "GROK_TEMPLATE" ? ["Grok"] : [],
    url: "", content: "", instructions: "", isPublic: true,
  };
}

export function creationSlug(item: Pick<AiCreation, "title" | "id">): string {
  return item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55).replace(/-$/g, "") || `skill-${item.id.slice(0, 8)}`;
}

/** Preserve an existing SKILL.md; otherwise wrap the author's instructions in standard metadata. */
export function creationExport(item: AiCreation): { filename: string; text: string } {
  if (item.kind === "SKILL") {
    const text = /^---\r?\n/.test(item.content)
      ? item.content
      : `---\nname: ${creationSlug(item)}\ndescription: ${JSON.stringify(item.description)}\n---\n\n${item.content}`;
    return { filename: "SKILL.md", text };
  }
  const extension = ["GROK_TEMPLATE", "PROMPT"].includes(item.kind) ? "txt" : "md";
  return { filename: `${creationSlug(item)}.${extension}`, text: item.content };
}
