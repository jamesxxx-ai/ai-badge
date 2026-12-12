/**
 * Synthetic illustration of evidence tiers, not an API response or schema.
 * Keep unimplemented fields out; canonical contracts remain in the API documentation.
 */
const EXAMPLE = {
  profile: "alexchen",
  provenance: "SYNTHETIC_DEMO",
  evidence: [
    { field: "github", status: "VERIFIED", method: "OAuth + live API", verifiedAt: "2026-12-10" },
    { field: "linkedin", status: "OWNERSHIP_VERIFIED" },
    { field: "codex", status: "SEMI_VERIFIED" },
    { field: "bio", status: "SELF_REPORTED" },
  ],
  openTo: [
    { service: "MCP integration review", availability: "AVAILABLE", provenance: "SELF_REPORTED" },
  ],
  endpoints: {
    markdown: "/u/alexchen/agent.md",
    rest: "/api/v1/u/alexchen/agent.json",
    mcp: "/api/mcp",
  },
};

export function AgentViewCard() {
  return (
    <div className="code-card agent-view">
      <div className="code-head">
        <span>agent.json</span>
        <span>Illustrative example</span>
      </div>
      <pre tabIndex={0} aria-label="Illustrative Agent JSON">{JSON.stringify(EXAMPLE, null, 2)}</pre>
      <span className="fine">Illustrative structure. See the API documentation for the full schema.</span>
    </div>
  );
}
