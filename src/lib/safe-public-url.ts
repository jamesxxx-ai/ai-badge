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
