import { z } from "zod";
import { CREATION_KINDS, MAX_CREATIONS, MAX_CREATION_CONTENT, type AiCreation } from "./ai-creations";
import { isSafePublicUrl } from "./safe-public-url";

export const aiCreationSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1, "请填写作品名称").max(80, "作品名称最多 80 字"),
  kind: z.enum(Object.keys(CREATION_KINDS) as [keyof typeof CREATION_KINDS, ...Array<keyof typeof CREATION_KINDS>]),
  description: z.string().trim().min(1, "请介绍作品能解决什么问题").max(280, "简介最多 280 字"),
  agents: z.array(z.string().trim().min(1).max(40, "每个适用 Agent 名称最多 40 字")).max(8, "最多填写 8 个适用 Agent").transform(values => [...new Set(values)]),
  url: z.string().trim().max(2048).refine(isSafePublicUrl, "使用链接必须是公开 HTTPS 链接"),
  content: z.string().max(MAX_CREATION_CONTENT, "正文最多 30,000 字符"),
  instructions: z.string().trim().max(2000, "使用说明最多 2,000 字"),
  isPublic: z.boolean(),
}).strict().refine(item => Boolean(item.url || item.content.trim()), {
  message: "请至少提供使用链接或可复制的正文，让别人能拿去使用", path: ["url"],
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
