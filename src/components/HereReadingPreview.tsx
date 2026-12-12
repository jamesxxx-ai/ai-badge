"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { Reveal } from "./MotionPrimitives";

type Mode = "human" | "agent";

export function HereReadingPreview({
  eyebrow,
  titleLines,
  body,
  linkLabel,
  caption,
  human,
  agent,
  defaultMode = "human",
}: {
  eyebrow: string;
  titleLines: readonly [string, string];
  body: string;
  linkLabel: string;
  caption: string;
  human: ReactNode;
  agent: ReactNode;
  defaultMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);

  return (
    <section className="section wrap split" id="read">
      <Reveal>
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>
            {titleLines[0]}
            <br />
            {titleLines[1]}
          </h2>
          <p className="body-copy">{body}</p>

          <div
            className="reading-switch-track"
            data-mode={mode}
            role="group"
            aria-label="Reading view"
          >
            <span className="reading-switch-thumb" aria-hidden="true" />
            <button
              type="button"
              className="reading-switch-btn"
              onClick={() => setMode("human")}
              aria-pressed={mode === "human"}
              aria-controls="reading-preview"
            >
              <span className="switch-dot" aria-hidden="true" />
              <span>For people</span>
            </button>
            <button
              type="button"
              className="reading-switch-btn"
              onClick={() => setMode("agent")}
              aria-pressed={mode === "agent"}
              aria-controls="reading-preview"
            >
              <span className="switch-dot" aria-hidden="true" />
              <span>For agents</span>
            </button>
          </div>

          <p className="reading-mode-hint">
            {mode === "human"
              ? "Viewing the human-legible public profile passport."
              : "Viewing structured, evidence-graded JSON for agents."}
          </p>

          <div className="mt-6">
            <Link className="inline-link" href="/for-agents">
              {linkLabel} ↗
            </Link>
          </div>
        </div>
      </Reveal>

      <Reveal delay={100}>
        <div>
          <div className="reading-preview" id="reading-preview" aria-live="polite">
            <div key={mode} className="reading-pane-animate">
              {mode === "human" ? human : agent}
            </div>
          </div>
          <span className="stage-caption">{caption}</span>
        </div>
      </Reveal>
    </section>
  );
}
