// Public namespace ownership proof only. The signing key stays outside source control.
export function GET() {
  return new Response("v=MCPv1; k=ed25519; p=hP/UIOIlldiFr8aMFt7exnV07ZYiRcoNJ34vW8ltyI4=\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
}
