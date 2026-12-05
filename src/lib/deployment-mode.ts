/** Public sharing works without provisioning a database or OAuth applications. */
export function isPublicPreview(): boolean {
  return process.env.PUBLIC_PREVIEW === "true" || !process.env.DATABASE_URL;
}
