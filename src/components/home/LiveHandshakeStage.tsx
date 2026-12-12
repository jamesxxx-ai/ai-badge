"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FileCode2, ShieldCheck, Sparkles, Terminal } from "lucide-react";

type StageStep = {
  id: string;
  num: string;
  label: string;
  agentClient: string;
  command: string;
  responseTag: string;
  prismLabel: string;
  passportRowTitle: string;
  passportRowDetail: string;
  passportTier: "VERIFIED" | "MCP CONNECTION" | "STATIC CHECKED" | "SELF-REPORTED";
  tierTone: string;
};

const STEPS: StageStep[] = [
  {
    id: "discover",
    num: "01",
    label: "Discover",
    agentClient: "Autonomous Agent · Search",
    command: "GET /api/v1/people?skill=mcp",
    responseTag: "200 OK · Opted-in match",
    prismLabel: "CONSENT FILTER",
    passportRowTitle: "Alex Chen · @alexchen",
    passportRowDetail: "Independent builder · AI Agents",
    passportTier: "SELF-REPORTED",
    tierTone: "border-white/20 bg-white/10 text-[#d0d9d3]",
  },
  {
    id: "verify",
    num: "02",
    label: "Verify proof",
    agentClient: "Agent Reader · Evidence",
    command: "GET /api/v1/u/alexchen/profile.json",
    responseTag: "200 OK · Provenance tiers",
    prismLabel: "EVIDENCE GRADED",
    passportRowTitle: "GitHub + Codex MCP",
    passportRowDetail: "OAuth live API · MCP handshake",
    passportTier: "VERIFIED",
    tierTone: "border-[#34d399]/40 bg-[#10b981]/20 text-[#6ee7b7]",
  },
  {
    id: "skill",
    num: "03",
    label: "Read skill",
    agentClient: "MCP Client · Tool Call",
    command: 'callTool("get_tool_content", "research-brief")',
    responseTag: "200 OK · sha256 verified",
    prismLabel: "SHA-256 ARTIFACT",
    passportRowTitle: "Research Brief · SKILL.md",
    passportRowDetail: "Static syntax checked · Runtime untested",
    passportTier: "STATIC CHECKED",
    tierTone: "border-[#93c5fd]/35 bg-[#3b82f6]/15 text-[#bfdbfe]",
  },
  {
    id: "collaborate",
    num: "04",
    label: "Collaborate",
    agentClient: "Agent Handoff · Human",
    command: "GET /u/alexchen/agent.md#services",
    responseTag: "200 OK · Terms & contact",
    prismLabel: "HUMAN APPROVAL",
    passportRowTitle: "MCP integration reviews",
    passportRowDetail: "Available · 3–7 days · External link",
    passportTier: "MCP CONNECTION",
    tierTone: "border-[#fde68a]/35 bg-[#f59e0b]/15 text-[#fde68a]",
  },
];

export function LiveHandshakeStage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [paused]);

  const step = STEPS[active];

  return (
    <div
      className="handshake-stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Interactive Agent to Human protocol preview"
    >
      <img
        src="/images/creative/obsidian-prism.jpg"
        alt=""
        aria-hidden="true"
        className="handshake-bg-art"
      />
      <div className="handshake-scrim" aria-hidden="true" />

      <div className="handshake-inner">
        <div className="handshake-topbar">
          <div className="flex items-center gap-2.5">
            <span className="terminal-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-wider text-[#9fb2a7]">
              <span className="hero-live-dot" aria-hidden="true" />
              <span>AGENT ↔ HUMAN HANDSHAKE</span>
            </span>
          </div>
          <span className="mono hidden text-[10.5px] text-[#7c8c83] sm:inline">
            Interactive synthetic walkthrough · Markdown / REST / MCP
          </span>
        </div>

        <div className="handshake-flow">
          {/* Left: Incoming Agent */}
          <div className="handshake-node">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#9fb2a7]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#e4ece7]">
                <Terminal className="h-3.5 w-3.5 text-[#34d399]" />
                {step.agentClient}
              </span>
              <span className="mono text-[10px] text-[#6ee7b7]">REQ</span>
            </div>
            <div
              key={`cmd-${step.id}`}
              className="handshake-cmd reading-pane-animate"
            >
              <code>{step.command}</code>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px]">
              <span className="mono text-[#6ee7b7]">{step.responseTag}</span>
              <span className="text-[#7c8c83]">No login</span>
            </div>
          </div>

          {/* Center: Luminous Nano Banana Prism Core + Animated Signal Beams */}
          <div className="handshake-prism-col">
            <svg
              className="handshake-beam handshake-beam-left"
              viewBox="0 0 80 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 12 H78"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
              />
              <path
                className="beam-pulse"
                d="M2 12 H78"
                stroke="#34d399"
                strokeWidth="2"
                strokeDasharray="14 26"
              />
            </svg>

            <div className="handshake-prism-ring">
              <img
                src="/images/creative/hero-portal.jpg"
                alt=""
                aria-hidden="true"
                className="handshake-prism-img"
              />
              <div className="handshake-prism-core">
                <ShieldCheck className="h-5 w-5 text-[#6ee7b7]" />
              </div>
            </div>

            <svg
              className="handshake-beam handshake-beam-right"
              viewBox="0 0 80 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 12 H78"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="1.5"
              />
              <path
                className="beam-pulse"
                d="M2 12 H78"
                stroke="#34d399"
                strokeWidth="2"
                strokeDasharray="14 26"
              />
            </svg>

            <span className="handshake-prism-label">{step.prismLabel}</span>
          </div>

          {/* Right: Verified Human Passport */}
          <div className="handshake-node handshake-passport-node">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#e4ece7]">
                <Sparkles className="h-3.5 w-3.5 text-[#6ee7b7]" />
                Human Passport
              </span>
              <span className="mono text-[10px] text-[#8fa196]">
                here / alexchen
              </span>
            </div>

            <div
              key={`row-${step.id}`}
              className="handshake-passport-card reading-pane-animate"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#f8faf9]">
                    {step.passportRowTitle}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#a7b6ad]">
                    {step.passportRowDetail}
                  </div>
                </div>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34d399]" />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span
                  className={`mono rounded-md border px-2 py-0.5 text-[9.5px] font-medium ${step.tierTone}`}
                >
                  {step.passportTier}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#8fa196]">
                  <FileCode2 className="h-3 w-3" />
                  <span>Owner-controlled</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Interactive Selector Rail */}
        <div className="handshake-steps" role="tablist" aria-label="Protocol stages">
          {STEPS.map((s, idx) => {
            const isActive = idx === active;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActive(idx);
                  setPaused(true);
                }}
                className={`handshake-step-btn ${isActive ? "is-active" : ""}`}
              >
                <span className="mono text-[10px] opacity-70">{s.num}</span>
                <span className="text-xs font-medium">{s.label}</span>
                {isActive && (
                  <span
                    key={`prog-${active}-${paused ? "paused" : "play"}`}
                    className={`handshake-step-progress ${
                      paused ? "is-paused" : ""
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
