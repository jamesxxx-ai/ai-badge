export const CREATION_KINDS = {
  SKILL: { label: "Skill", hint: "Reusable agent skills & instructions" },
  PROMPT: { label: "Agent task template", hint: "An executable task template with explicit inputs and outputs" },
  AGENT: { label: "Agent / subagent configuration", hint: "Roles, rules, and tool configuration loadable by a specific framework" },
  WORKFLOW: { label: "Executable workflow", hint: "A workflow file its runtime can import and execute" },
  MCP: { label: "MCP tool", hint: "An MCP server you built, with installation instructions" },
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
    trigger: "", runtime: "", inputs: "", outputs: "", dependencies: "No extra dependencies",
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
