import Link from "next/link";
import type { PublicProfile } from "@/lib/profile-loader";
import { BrandWordmark } from "./BrandWordmark";

const HEAT_COLORS = ["#e6ece7", "#cbe5d5", "#86c59f", "#348a5b", "#166534"];

export function MiniProfile({ profile: p }: { profile: PublicProfile }) {
  return (
    <div className="mini-profile">
      <div className="mini-top">
        <span className="mono">here / {p.user.username}</span>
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
        <span>{p.activity.activeDays30d} active days this month</span>
      </div>
      <div
        className="heat"
        role="img"
        aria-label="Synthetic example activity heatmap"
      >
        {p.activity.heatmap.weeks
          .slice(-26)
          .flat()
          .map((c) => (
            <i
              key={c.date}
              style={{
                background: HEAT_COLORS[c.combinedLevel] || HEAT_COLORS[0],
              }}
              title={`${c.date} · Synthetic example`}
            />
          ))}
      </div>
      <Link className="mini-work" href="/u/alexchen#creations">
        <span className="file-icon">↳</span>
        <div>
          <strong>Research Brief</strong>
          <p>A reusable agent skill</p>
        </div>
        <span>↗</span>
      </Link>
    </div>
  );
}

export function HereFooter() {
  return (
    <footer className="footer">
      <div>
        <Link className="brand" href="/">
          <BrandWordmark />
        </Link>
        <p>Your personal home in the agent era.</p>
      </div>
      <div className="footer-links flex-wrap">
        <Link href="/u/alexchen">Example profile</Link>
        <Link href="/for-agents">For agents</Link>
        <Link href="/privacy">Privacy</Link>
        <a
          href="https://github.com/jamesxxx-ai/ai-badge"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source ↗
        </a>
      </div>
      <nav
        aria-label="Developer documentation"
        className="col-span-full flex flex-wrap gap-x-5 gap-y-2 border-t border-[rgba(17,21,19,0.08)] pt-5 text-xs text-[#5c635f]"
      >
        <Link href="/docs">Documentation</Link>
        <Link href="/docs/api">REST API</Link>
        <Link href="/docs/mcp">MCP</Link>
        <Link href="/docs/first-call">First call</Link>
        <Link href="/docs/people">Discovery &amp; privacy</Link>
      </nav>
    </footer>
  );
}

export function CodeCard() {
  return (
    <div className="code-card">
      <div className="code-head">
        <div className="flex items-center gap-3">
          <span className="terminal-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="mono">profile.json</span>
        </div>
        <span>Illustrative example</span>
      </div>
      <pre>
        {JSON.stringify(
          {
            name: "Alex Chen",
            specialties: ["AI Agents", "MCP"],
            creations: ["Research Brief"],
            provenance: "SYNTHETIC_DEMO",
          },
          null,
          2
        )}
      </pre>
      <span className="fine">
        Illustrative structure. See the API documentation for the full schema.
      </span>
    </div>
  );
}
