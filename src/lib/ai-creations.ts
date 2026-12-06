export const CREATION_KINDS = {
  SKILL: { label: "Skill", hint: "可复用的 Agent 技能与执行步骤" },
  PROMPT: { label: "Agent 任务模板", hint: "含明确输入与输出的可执行任务模板" },
  AGENT: { label: "Agent / Subagent 配置包", hint: "指定框架可加载的角色、规则与工具配置" },
  WORKFLOW: { label: "可执行工作流", hint: "运行环境可导入执行的工作流文件" },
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
  delivery: "INLINE" | "FILE" | "PACKAGE" | "MCP_ENDPOINT";
  format: "MARKDOWN" | "TEXT" | "JSON" | "YAML";
  trigger: string;
  runtime: string;
  inputs: string;
  outputs: string;
  dependencies: string;
  isPublic: boolean;
}

export function newAiCreation(kind: CreationKind = "SKILL"): AiCreation {
  return {
    id: crypto.randomUUID(), title: "", kind, description: "",
    agents: [],
    url: "", content: "", instructions: "", isPublic: true,
    delivery: kind === "MCP" ? "MCP_ENDPOINT" : "INLINE",
    format: kind === "WORKFLOW" ? "JSON" : kind === "PROMPT" ? "TEXT" : "MARKDOWN",
    trigger: "", runtime: "", inputs: "", outputs: "", dependencies: "无额外依赖",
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
  const extension = { MARKDOWN: "md", TEXT: "txt", JSON: "json", YAML: "yaml" }[item.format];
  return { filename: `${creationSlug(item)}.${extension}`, text: item.content };
}
