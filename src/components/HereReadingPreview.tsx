"use client";
import { useState } from "react";
import type { ReactNode } from "react";

type Mode = "human" | "agent";

export function HereReadingPreview({ human, agent, defaultMode = "human" }: { human: ReactNode; agent: ReactNode; defaultMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  return (
    <>
      <div className="switch-list" role="group" aria-label="Reading view">
        <button type="button" onClick={() => setMode("human")} aria-pressed={mode === "human"} aria-controls="reading-preview">
          For people <span>{mode === "human" ? "−" : "+"}</span>
        </button>
        <button type="button" onClick={() => setMode("agent")} aria-pressed={mode === "agent"} aria-controls="reading-preview">
          For agents <span>{mode === "agent" ? "−" : "+"}</span>
        </button>
      </div>
      <div className="reading-preview" id="reading-preview" aria-live="polite">
        {mode === "human" ? human : agent}
      </div>
    </>
  );
}
