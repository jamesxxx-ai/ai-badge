import { z } from "zod";
import { aiCreationsSchema } from "./ai-creations-input";
import { isSafePublicUrl } from "./safe-public-url";
export { isSafePublicUrl } from "./safe-public-url";

import { visibilityKeys } from "./visibility";
export { visibilityKeys } from "./visibility";

const publicUrl = z.string().trim().max(2048).refine(isSafePublicUrl, "Enter a valid public HTTPS URL");
const optionalText = (max: number) => z.string().trim().max(max).optional();

export const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1, "Display name is required").max(60).optional(),
  avatarUrl: publicUrl.optional(),
  selfProfile: z.object({
    bio: optionalText(500), city: optionalText(80),
    specialties: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
    currentStatus: z.enum(["HIRING", "OPEN_TO_GIGS", "JOB_SEEKING", "HIDDEN"]).optional(),
    linkedinProfileUrl: publicUrl.optional(),
    creations: aiCreationsSchema.optional(),
    productLinks: z.array(z.object({ name: z.string().trim().min(1).max(100), url: publicUrl.refine(Boolean, "Project URL is required"), description: optionalText(300) }).strict()).max(10).optional(),
    hackathonAwards: z.array(z.object({ event: z.string().trim().min(1).max(120), award: z.string().trim().min(1).max(120), project: optionalText(120), year: optionalText(10), url: publicUrl.optional() }).strict()).max(10).optional(),
  }).strict().optional(),
  visibility: z.partialRecord(z.enum(visibilityKeys as [typeof visibilityKeys[number], ...typeof visibilityKeys[number][]]), z.boolean()).optional(),
}).strict();

export const deleteAccountSchema = z.object({ confirmation: z.literal("DELETE") }).strict();
