import { z } from "zod";
import { CREATION_KINDS, MAX_CREATIONS, MAX_CREATION_CONTENT, type AiCreation } from "./ai-creations";
import { isSafePublicUrl } from "./safe-public-url";

export const aiCreationSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "请填写作品名称").max(80, "作品名称最多 80 字"),
  kind: z.enum(Object.keys(CREATION_KINDS) as [keyof typeof CREATION_KINDS, ...Array<keyof typeof CREATION_KINDS>]),
  description: z.string().trim().min(1, "请介绍作品能解决什么问题").max(280, "简介最多 280 字"),
  agents: z.array(z.string().trim().min(1).max(40, "每个适用 Agent 名称最多 40 字")).min(1, "请填写至少一个适用 Agent / 框架").max(8, "最多填写 8 个适用 Agent").transform(values => [...new Set(values)]),
  url: z.string().trim().max(2048).refine(isSafePublicUrl, "使用链接必须是公开 HTTPS 链接"),
  content: z.string().max(MAX_CREATION_CONTENT, "正文最多 30,000 字符"),
  instructions: z.string().trim().min(1, "请填写 Agent 如何加载或调用此工具").max(2000, "使用说明最多 2,000 字"),
  delivery: z.enum(["INLINE", "FILE", "PACKAGE", "MCP_ENDPOINT"]),
  format: z.enum(["MARKDOWN", "TEXT", "JSON", "YAML"]),
  trigger: z.string().trim().min(1, "请填写使用时机").max(500),
  runtime: z.string().trim().min(1, "请填写运行环境与版本要求").max(500),
  inputs: z.string().trim().min(1, "请填写输入；无需输入时请注明").max(1000),
  outputs: z.string().trim().min(1, "请填写预期输出").max(1000),
  dependencies: z.string().trim().min(1, "请填写依赖或注明无额外依赖").max(1000),
  isPublic: z.boolean(),
}).strict().superRefine((item, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (item.delivery === "INLINE" && !item.content.trim()) issue("content", "请提供 Agent 可直接使用的完整内容");
  if (item.delivery === "INLINE" && item.url) issue("url", "本站正文无需外部链接；含附件的工具请选择完整工具包作为内容入口");
  if (item.delivery !== "INLINE" && !item.url) issue("url", "请提供实际文件、完整工具包或 MCP 端点地址");
  if (item.delivery !== "INLINE" && item.content.trim()) issue("content", "外部文件或服务请使用链接；补充信息放在加载 / 调用方法中");
  if (item.kind === "MCP" && !["MCP_ENDPOINT", "PACKAGE"].includes(item.delivery)) issue("delivery", "MCP 工具需要服务端点或可安装工具包");
  if (item.kind !== "MCP" && item.delivery === "MCP_ENDPOINT") issue("delivery", "只有 MCP 工具使用服务端点");
  if (item.kind === "PROMPT" && !["INLINE", "FILE"].includes(item.delivery)) issue("delivery", "任务模板需要完整正文或原始文件");
  if (item.kind === "WORKFLOW" && item.delivery === "INLINE" && item.format !== "JSON") issue("format", "内嵌工作流须提供可导入的 JSON；其他原生格式请提供文件或完整工具包");
  if (item.kind === "SKILL" && item.delivery === "INLINE" && item.format !== "MARKDOWN") issue("format", "Skill 正文须为 Markdown");
  if (item.delivery === "INLINE" && item.format === "JSON") {
    try { const value = JSON.parse(item.content); if (!value || typeof value !== "object") throw new Error(); }
    catch { issue("content", "请提供有效的 JSON 对象或数组"); }
  }
});

export const aiCreationsSchema = z.array(aiCreationSchema).max(MAX_CREATIONS, "最多展示 20 件作品")
  .refine(items => new Set(items.map(item => item.id)).size === items.length, "作品 ID 不能重复");

/** Filter before serializing to visitors, including text bodies and private links. */
export function readAiCreations(value: unknown, showSection: boolean, owner = false): AiCreation[] {
  if (!owner && !showSection) return [];
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_CREATIONS).flatMap(raw => {
    const parsed = aiCreationSchema.safeParse(raw);
    return parsed.success && (owner || parsed.data.isPublic) ? [parsed.data] : [];
  });
}
