import { z } from "zod";
import { CREATION_KINDS, MAX_CREATIONS, MAX_CREATION_CONTENT, type AiCreation } from "./ai-creations";
import { isSafePublicUrl } from "./safe-public-url";

export const aiCreationSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "Enter a creation name").max(80, "Name must be 80 characters or fewer"),
  kind: z.enum(Object.keys(CREATION_KINDS) as [keyof typeof CREATION_KINDS, ...Array<keyof typeof CREATION_KINDS>]),
  description: z.string().trim().min(1, "Describe what this creation does").max(280, "Description must be 280 characters or fewer"),
  agents: z.array(z.string().trim().min(1).max(40, "Each agent name must be 40 characters or fewer")).min(1, "Add at least one compatible agent / framework").max(8, "Add up to 8 compatible agents").transform(values => [...new Set(values)]),
  url: z.string().trim().max(2048).refine(isSafePublicUrl, "Use a public HTTPS URL"),
  content: z.string().max(MAX_CREATION_CONTENT, "Content must be 30,000 characters or fewer"),
  instructions: z.string().trim().min(1, "Explain how an agent loads or calls this tool").max(2000, "Instructions must be 2,000 characters or fewer"),
  delivery: z.enum(["INLINE", "FILE", "PACKAGE", "MCP_ENDPOINT"]),
  format: z.enum(["MARKDOWN", "TEXT", "JSON", "YAML"]),
  trigger: z.string().trim().min(1, "Describe when to use it").max(500),
  runtime: z.string().trim().min(1, "Specify the runtime and required version").max(500),
  inputs: z.string().trim().min(1, "Specify the inputs, or state that none are needed").max(1000),
  outputs: z.string().trim().min(1, "Specify the expected outputs").max(1000),
  dependencies: z.string().trim().min(1, "List dependencies, or state that none are needed").max(1000),
  isPublic: z.boolean(),
}).strict().superRefine((item, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (item.delivery === "INLINE" && !item.content.trim()) issue("content", "Provide complete content that an agent can use");
  if (item.delivery === "INLINE" && item.url) issue("url", "Inline content does not need an external URL. Use a complete package for tools with attachments.");
  if (item.delivery !== "INLINE" && !item.url) issue("url", "Provide a raw file, complete package, or MCP endpoint URL");
  if (item.delivery !== "INLINE" && item.content.trim()) issue("content", "Use a URL for external files or services. Put extra details in the loading instructions.");
  if (item.kind === "MCP" && !["MCP_ENDPOINT", "PACKAGE"].includes(item.delivery)) issue("delivery", "MCP tools require a server endpoint or installable package");
  if (item.kind !== "MCP" && item.delivery === "MCP_ENDPOINT") issue("delivery", "Only MCP tools can use a server endpoint");
  if (item.kind === "PROMPT" && !["INLINE", "FILE"].includes(item.delivery)) issue("delivery", "Task templates require full inline content or a raw file");
  if (item.kind === "WORKFLOW" && item.delivery === "INLINE" && item.format !== "JSON") issue("format", "Inline workflows must be importable JSON. Use a file or complete package for other native formats.");
  if (item.kind === "SKILL" && item.delivery === "INLINE" && item.format !== "MARKDOWN") issue("format", "Inline Skills must use Markdown");
  if (item.delivery === "INLINE" && item.format === "JSON") {
    try { const value = JSON.parse(item.content); if (!value || typeof value !== "object") throw new Error(); }
    catch { issue("content", "Provide a valid JSON object or array"); }
  }
});

export const aiCreationsSchema = z.array(aiCreationSchema).max(MAX_CREATIONS, "You can display up to 20 creations")
  .refine(items => new Set(items.map(item => item.id)).size === items.length, "Creation IDs must be unique");

/** Filter before serializing to visitors, including text bodies and private links. */
export function readAiCreations(value: unknown, showSection: boolean, owner = false): AiCreation[] {
  if (!owner && !showSection) return [];
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_CREATIONS).flatMap(raw => {
    const parsed = aiCreationSchema.safeParse(raw);
    return parsed.success && (owner || parsed.data.isPublic) ? [parsed.data] : [];
  });
}
