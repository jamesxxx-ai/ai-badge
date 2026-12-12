"use client";

import { useState } from "react";

/**
 * Synthetic illustration of evidence tiers, not an API response or schema.
 * Keep unimplemented fields out; canonical contracts remain in the API documentation.
 */
const EXAMPLE = {
  profile: "alexchen",
  provenance: "SYNTHETIC_DEMO",
  evidence: [
    {
      field: "github",
      status: "VERIFIED",
      method: "OAuth + live API",
      verifiedAt: "2026-12-10",
    },
    { field: "linkedin", status: "OWNERSHIP_VERIFIED" },
    { field: "codex", status: "SEMI_VERIFIED" },
    { field: "bio", status: "SELF_REPORTED" },
  ],
  openTo: [
    {
      service: "MCP integration review",
      availability: "AVAILABLE",
      provenance: "SELF_REPORTED",
    },
  ],
  endpoints: {
    markdown: "/u/alexchen/agent.md",
    rest: "/api/v1/u/alexchen/agent.json",
    mcp: "/api/mcp",
  },
};

const EXAMPLE_TEXT = JSON.stringify(EXAMPLE, null, 2);

function renderHighlightedLine(line: string) {
  const keyMatch = line.match(/^(\s*)"([^"]+)"(: )(.*)$/);
  if (!keyMatch) {
    return <span className="json-punct">{line}</span>;
  }
  const [, indent, key, colon, rest] = keyMatch;
  let valueNode: React.ReactNode = <span className="json-punct">{rest}</span>;

  if (rest.startsWith('"')) {
    const strClass =
      rest.includes('"VERIFIED"') || rest.includes('"AVAILABLE"')
        ? "json-badge-verified"
        : rest.includes('"OWNERSHIP_VERIFIED"')
        ? "json-badge-ownership"
        : rest.includes('"SEMI_VERIFIED"')
        ? "json-badge-semi"
        : rest.includes('"SELF_REPORTED"')
        ? "json-badge-self"
        : "json-str";
    const comma = rest.endsWith(",") ? "," : "";
    const core = comma ? rest.slice(0, -1) : rest;
    valueNode = (
      <>
        <span className={strClass}>{core}</span>
        {comma && <span className="json-punct">{comma}</span>}
      </>
    );
  }

  return (
    <>
      {indent}
      <span className="json-key">&quot;{key}&quot;</span>
      <span className="json-punct">{colon}</span>
      {valueNode}
    </>
  );
}

export function AgentViewCard() {
  const [copied, setCopied] = useState(false);

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(EXAMPLE_TEXT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-card agent-view">
      <div className="terminal-scan-beam" aria-hidden="true" />
      <div className="code-head">
        <div className="flex items-center gap-3">
          <span className="terminal-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="mono text-[11px] text-[#cfd8d2]">
            agent.json · Illustrative example
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="terminal-status-badge">200 OK</span>
          <button type="button" className="code-copy-btn" onClick={copyJson}>
            {copied ? "Copied" : "Copy JSON"}
          </button>
        </div>
      </div>

      <pre tabIndex={0} aria-label="Illustrative Agent JSON">
        {EXAMPLE_TEXT.split("\n").map((line, i) => (
          <div
            key={i}
            className="json-line-animate"
            style={{ animationDelay: `${i * 14}ms` }}
          >
            {renderHighlightedLine(line)}
          </div>
        ))}
      </pre>

      <span className="sr-only" aria-live="polite">
        {copied ? "Example JSON copied" : ""}
      </span>
      <span className="fine">
        Illustrative structure. See the API documentation for the full schema.
      </span>
    </div>
  );
}
