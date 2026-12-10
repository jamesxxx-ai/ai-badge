import { z } from "zod";
import { isSafePublicUrl } from "./safe-public-url";
export const currencies = ["USD", "CNY", "EUR", "GBP", "JPY", "HKD", "SGD"] as const;
export const currencyScale = (currency: string) => currency === "JPY" ? 1 : 100;
const amount = z.number().int().min(0).max(2_000_000_000).nullable().default(null);
const days = z.number().int().min(1).max(3650).nullable().default(null);
export const serviceSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  title: z.string().trim().min(1).max(80), description: z.string().trim().min(1).max(400),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  priceMinMinor: amount, priceMaxMinor: amount, currency: z.enum(currencies).default("USD"),
  pricingUnit: z.enum(["FIXED", "HOURLY", "PER_TASK", "PER_PROJECT"]).default("PER_PROJECT"),
  deliveryDaysMin: days, deliveryDaysMax: days,
  availability: z.enum(["AVAILABLE", "LIMITED", "UNAVAILABLE"]).default("AVAILABLE"),
  availableFrom: z.iso.datetime().nullable().default(null),
  contactMethod: z.enum(["URL", "X_DM", "GITHUB"]).default("URL"),
  contactUrl: z.string().trim().min(1).max(2048).refine(v => v.startsWith("https://") && isSafePublicUrl(v), "Contact must be a public HTTPS URL"),
  isPublic: z.boolean().default(true),
}).strict().superRefine((s, ctx) => {
  for (const [min, max, path] of [[s.priceMinMinor, s.priceMaxMinor, "priceMaxMinor"], [s.deliveryDaysMin, s.deliveryDaysMax, "deliveryDaysMax"]] as const) {
    if ((min === null) !== (max === null) || (min !== null && max !== null && min > max)) ctx.addIssue({ code: "custom", path: [path], message: "Provide a complete range with the minimum no greater than the maximum" });
  }
  const host = (() => { try { return new URL(s.contactUrl).hostname; } catch { return ""; } })();
  if (s.contactMethod === "X_DM" && !["x.com", "twitter.com"].includes(host)) ctx.addIssue({ code: "custom", path: ["contactUrl"], message: "X contact links must use x.com or twitter.com" });
  if (s.contactMethod === "GITHUB" && host !== "github.com") ctx.addIssue({ code: "custom", path: ["contactUrl"], message: "GitHub contact links must use github.com" });
});
export const servicesSchema = z.array(serviceSchema).max(10).superRefine((rows, ctx) => {
  const ids = rows.flatMap(s => s.id ? [s.id] : []);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "Service IDs must be unique" });
});
export type ServiceInput = z.infer<typeof serviceSchema>;
export type PublicService = ServiceInput & { id: string; provenance: "SELF_REPORTED" };
export function projectService(s: PublicService) {
  const scale = currencyScale(s.currency);
  return { id: s.id, title: s.title, description: s.description, tags: s.tags,
    price: { min: s.priceMinMinor === null ? null : s.priceMinMinor / scale, max: s.priceMaxMinor === null ? null : s.priceMaxMinor / scale, minMinor: s.priceMinMinor, maxMinor: s.priceMaxMinor, currency: s.currency, unit: s.pricingUnit },
    deliveryDays: { min: s.deliveryDaysMin, max: s.deliveryDaysMax }, availability: s.availability,
    availableFrom: s.availableFrom, contact: { method: s.contactMethod, url: s.contactUrl }, provenance: "SELF_REPORTED" as const,
  };
}
