import { prefersMarkdown } from "./markdown-negotiation";

const LEGACY_ORIGIN = "https://ai-badge.vercel.app";
const PRIMARY_ORIGIN = "https://heyhere.vercel.app";

/** Move browser visits before issuing host-bound OAuth cookies; keep machine URLs working. */
export function canonicalRedirect(request: Request, configuredOrigin: string | undefined): URL | null {
  if (configuredOrigin?.replace(/\/$/, "") !== PRIMARY_ORIGIN) return null;
  const current = new URL(request.url);
  if (current.origin !== LEGACY_ORIGIN || !["GET", "HEAD"].includes(request.method)) return null;

  const oauthStart = /^\/api\/auth\/oauth\/(github|x|youtube|linkedin|huggingface)\/start$/.test(current.pathname);
  const browserPage = /^\/(?:$|login$|dashboard$|admin$|verify$|try$|privacy$|for-agents$|docs(?:\/(?:api|mcp|first-call|people))?$|u\/[a-zA-Z0-9_-]+(?:\/score)?$)/.test(current.pathname);
  if (!oauthStart && (!browserPage || prefersMarkdown(request.headers.get("accept")))) return null;

  const target = new URL(PRIMARY_ORIGIN);
  target.pathname = current.pathname;
  target.search = current.search;
  return target;
}
