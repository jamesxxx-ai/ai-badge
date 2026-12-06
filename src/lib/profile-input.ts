import { z } from "zod";

export const visibilityKeys = [
  "showToolsWall", "showSelfReportedTools", "showGithub", "showHuggingFace",
  "showMcpServices", "showHeatmap", "showActivityScore", "showBio", "showCity",
  "showSpecialties", "showProducts", "showAwards", "showSocials", "showCurrentStatus",
  "allowAgentRead", "showOnLeaderboard",
] as const;

export function isSafePublicUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password &&
      host.includes(".") && !host.endsWith(".local") && !host.endsWith(".internal") &&
      !host.endsWith(".localhost") && !/^\d+(\.\d+){3}$/.test(host) && !host.includes(":");
  } catch { return false; }
}

const publicUrl = z.string().trim().max(2048).refine(isSafePublicUrl, "请填写有效的公开 HTTPS 链接");
const optionalText = (max: number) => z.string().trim().max(max).optional();

export const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1, "昵称不能为空").max(60).optional(),
  avatarUrl: publicUrl.optional(),
  selfProfile: z.object({
    bio: optionalText(500), city: optionalText(80),
    specialties: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
    currentStatus: z.enum(["HIRING", "OPEN_TO_GIGS", "JOB_SEEKING", "HIDDEN"]).optional(),
    linkedinProfileUrl: publicUrl.optional(),
    productLinks: z.array(z.object({ name: z.string().trim().min(1).max(100), url: publicUrl.refine(Boolean, "产品链接不能为空"), description: optionalText(300) }).strict()).max(10).optional(),
    hackathonAwards: z.array(z.object({ event: z.string().trim().min(1).max(120), award: z.string().trim().min(1).max(120), project: optionalText(120), year: optionalText(10), url: publicUrl.optional() }).strict()).max(10).optional(),
  }).strict().optional(),
  visibility: z.partialRecord(z.enum(visibilityKeys), z.boolean()).optional(),
}).strict();

export const deleteAccountSchema = z.object({ confirmation: z.literal("DELETE") }).strict();
