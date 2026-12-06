/** Select explicit Markdown only when it is at least as preferred as HTML. */
export function prefersMarkdown(accept: string | null): boolean {
  let markdown = 0, html = 0;
  for (const part of (accept || "").split(",")) {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    const qparam = params.map(s => s.trim()).find(s => s.startsWith("q="));
    const q = qparam ? Number(qparam.slice(2)) : 1;
    if (!Number.isFinite(q) || q < 0 || q > 1) continue;
    if (type === "text/markdown") markdown = q;
    if (type === "text/html") html = q;
  }
  return markdown > 0 && markdown >= html;
}
