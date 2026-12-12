import Link from "next/link";
import { EvidenceChip, type EvidenceTier } from "./EvidenceChip";

const LEVEL_COLORS = ["#e6ece7", "#cbe5d5", "#86c59f", "#348a5b", "#166534"];
const LEVELS = [1, 2, 3, 2, 0, 2, 4, 2, 3, 1, 2, 3, 2, 4, 1, 3, 2, 0, 3, 2, 4, 3, 2, 1];

type Row = {
  label: string;
  value: string;
  tier: EvidenceTier;
  detail?: string;
  href?: string;
};

const ROWS: Row[] = [
  {
    label: "GitHub",
    value: "3 AI repos · synced 2 days ago",
    tier: "verified",
    detail: "OAuth + live API",
  },
  { label: "LinkedIn", value: "Account ownership confirmed", tier: "ownership" },
  { label: "Codex", value: "Connected through MCP", tier: "mcp" },
  {
    label: "Research Brief",
    value: "A reusable agent skill · not runtime-tested",
    tier: "self",
    href: "/u/alexchen#creations",
  },
  {
    label: "Open to",
    value: "MCP integration reviews · 3–7 days",
    tier: "self",
    href: "/u/alexchen#services",
  },
];

/** Static, synthetic. Never wire this to real user data. */
export function BuilderProfilePreview() {
  return (
    <div className="mini-profile builder-preview">
      <div className="mini-top">
        <span className="mono">here / alexchen</span>
        <span className="muted">Synthetic example</span>
      </div>
      <div className="mini-id">
        <div className="avatar" aria-hidden="true">
          A<span>·</span>
        </div>
        <div>
          <h3>Alex Chen</h3>
          <p>Independent builder · AI Agents</p>
        </div>
      </div>
      <p className="mini-bio">Turning curiosity into code.</p>
      <div className="mini-activity">
        <span>Building consistently</span>
        <span>27 active days this month</span>
      </div>
      <div
        className="heat"
        role="img"
        aria-label="Synthetic example activity heatmap"
      >
        {Array.from({ length: 182 }, (_, i) => LEVELS[i % LEVELS.length]).map(
          (l, i) => (
            <i key={i} style={{ background: LEVEL_COLORS[l] }} />
          )
        )}
      </div>
      <ul className="proof-list">
        {ROWS.map((r) => {
          const inner = (
            <>
              <span className="proof-main">
                <strong>{r.label}</strong>
                <small>{r.value}</small>
              </span>
              <EvidenceChip tier={r.tier} detail={r.detail} />
            </>
          );
          return (
            <li key={r.label}>
              {r.href ? (
                <Link className="proof-row" href={r.href}>
                  {inner}
                </Link>
              ) : (
                <div className="proof-row">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
