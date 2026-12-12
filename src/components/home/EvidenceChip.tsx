export type EvidenceTier = "verified" | "ownership" | "mcp" | "self";

const LABEL: Record<EvidenceTier, string> = {
  verified: "VERIFIED",
  ownership: "OWNERSHIP VERIFIED",
  mcp: "MCP CONNECTION",
  self: "SELF-REPORTED",
};

/** Presentational only. The interactive, dark-themed ProvenanceBadge is for profile pages. */
export function EvidenceChip({ tier, detail }: { tier: EvidenceTier; detail?: string }) {
  return (
    <span className={"evidence-chip tier-" + tier}>
      {LABEL[tier]}
      {detail ? <i> · {detail}</i> : null}
    </span>
  );
}
