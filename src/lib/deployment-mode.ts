/** Public sharing works without provisioning a database or OAuth applications. */
export function isPublicPreview(): boolean {
  return process.env.PUBLIC_PREVIEW === "true" || !process.env.DATABASE_URL || (process.env.VERCEL_ENV === "preview" && process.env.PREVIEW_DATABASE_ISOLATED !== "true");
}
