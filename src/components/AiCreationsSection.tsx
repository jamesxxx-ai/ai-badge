"use client";

import { useState } from "react";
import {
  Bot,
  Boxes,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import {
  CREATION_KINDS,
  creationExport,
  type AiCreation,
  type CreationKind,
} from "@/lib/ai-creations";
import { SpotlightCard } from "./MotionPrimitives";
import type { CreationEvidence, CreationEvidenceMap } from "@/lib/creation-evidence";

const icons = {
  SKILL: Sparkles,
  PROMPT: FileText,
  AGENT: Bot,
  WORKFLOW: Workflow,
  MCP: Terminal,
};

const VISUAL_ART: Record<CreationKind, string> = {
  SKILL: "/images/creative/creation-skill-art.jpg",
  PROMPT: "/images/creative/creation-prompt-art.jpg",
  AGENT: "/images/creative/creation-skill-art.jpg",
  WORKFLOW: "/images/creative/creation-prompt-art.jpg",
  MCP: "/images/creative/creation-skill-art.jpg",
};

function CreationCard({
  item,
  manifestUrl,
  evidence,
  portfolio = false,
}: {
  item: AiCreation;
  manifestUrl?: string;
  evidence?: CreationEvidence;
  portfolio?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const Icon = icons[item.kind];
  const hasContent = item.delivery === "INLINE" && Boolean(item.content.trim());

  async function copy() {
    try {
      await navigator.clipboard.writeText(creationExport(item).text);
      setError("");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Expand the content and copy it manually.");
    }
  }

  function download() {
    const exported = creationExport(item);
    const url = URL.createObjectURL(
      new Blob([exported.text], { type: "text/plain;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = exported.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const staticTone =
    evidence?.staticCheck?.status === "STATIC_CHECKED"
      ? "border-[#bddcc9] bg-[#e6f4ec] text-[#166534]"
      : evidence?.staticCheck?.status === "FAILED"
      ? "border-[#efd1d4] bg-[#fdf2f2] text-[#a92f39]"
      : "border-[#ead9b7] bg-[#fcf8ee] text-[#855814]";

  return (
    <SpotlightCard
      as="article"
      tilt
      id={`creation-${item.id}`}
      className={`flex min-w-0 scroll-mt-36 flex-col rounded-2xl ${
        portfolio ? "p-5 sm:p-6" : "p-4 sm:p-5"
      }`}
    >
      {portfolio && (
        <div
          className="here-create-visual"
          aria-label="Creation overview"
        >
          <img
            src={VISUAL_ART[item.kind]}
            alt=""
            aria-hidden="true"
            className="here-create-cover-img"
          />
          <div className="here-create-cover-scrim" aria-hidden="true" />
          <span className="here-create-kind-pill">
            {CREATION_KINDS[item.kind].label} / {item.format}
          </span>
          <div>
            <strong>{item.title}</strong>
            <small className="mt-1">{item.outputs || item.description}</small>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3">
        <span className="rounded-xl border border-[rgba(17,21,19,0.08)] bg-[#f6f5f1] p-2.5 text-[#111513]">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="mono text-[10.5px] uppercase tracking-wider text-[#5c635f]">
            {CREATION_KINDS[item.kind].label}
          </span>
          <h3
            className={`mt-1 break-words font-semibold text-[#111513] ${
              portfolio ? "text-xl" : "text-base"
            }`}
          >
            {item.title}
          </h3>
        </div>
      </div>

      {evidence?.staticCheck && (
        <p
          className={`mt-3 inline-flex w-fit items-center rounded-md border px-2.5 py-1 text-[11px] font-medium ${staticTone}`}
        >
          {evidence.staticCheck.status === "STATIC_CHECKED"
            ? "Statically checked · Runtime untested"
            : evidence.staticCheck.status === "FAILED"
            ? "Static check failed"
            : evidence.staticCheck.status === "EXPIRED"
            ? "Static check expired"
            : "Static check pending"}{" "}
          · {evidence.staticCheck.checkedAt.slice(0, 10)}
        </p>
      )}

      {evidence?.usage && (
        <p className="mt-2.5 text-xs text-[#5c635f]">
          Anonymous reads in the last 30 days: {evidence.usage.readerDays30d}{" "}
          reader-days (deduplicated by reader and date; not authenticated agents)
        </p>
      )}

      <p className="mt-3 whitespace-pre-wrap break-words text-[13.5px] leading-6 text-[#4d5450]">
        {item.description}
      </p>

      {item.agents.length > 0 && (
        <div
          className="mt-3 flex flex-wrap items-center gap-1.5"
          aria-label="Author-declared compatible agents"
        >
          {item.agents.map((agent) => (
            <span
              key={agent}
              className="max-w-full break-words rounded-md border border-[rgba(17,21,19,0.08)] bg-[#f6f5f1] px-2.5 py-1 text-[11px] font-medium text-[#37403b]"
            >
              {agent}
            </span>
          ))}
        </div>
      )}

      {portfolio && (
        <dl className="mt-5 grid gap-3 border-y border-[rgba(17,21,19,0.08)] py-4 text-xs leading-6">
          {[
            ["Inputs", item.inputs],
            ["Outputs", item.outputs],
          ].map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3"
            >
              <dt className="text-[#5c635f]">{label}</dt>
              <dd className="whitespace-pre-wrap break-words text-[#111513]">
                {value || "Not specified"}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {item.instructions && (
        <details className="mt-3 text-xs text-[#4d5450]">
          <summary
            className={`cursor-pointer font-semibold text-[#111513] hover:text-[#166534] ${
              portfolio ? "py-2" : "py-1"
            }`}
          >
            Requirements
          </summary>
          <dl className="mt-2 space-y-2.5 whitespace-pre-wrap break-words rounded-xl border border-[rgba(17,21,19,0.08)] bg-[#f6f5f1] p-3.5 leading-6">
            {[
              ["When to use it", item.trigger],
              ["Runtime", item.runtime],
              ...(!portfolio
                ? [
                    ["Inputs", item.inputs],
                    ["Outputs", item.outputs],
                  ]
                : []),
              ["Dependencies", item.dependencies],
              ["Load / call", item.instructions],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold text-[#111513]">{label}</dt>
                <dd className="text-[#4d5450]">{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {hasContent && (
        <details className="mt-1.5 text-xs text-[#4d5450]">
          <summary
            className={`cursor-pointer font-semibold text-[#111513] hover:text-[#166534] ${
              portfolio ? "py-2" : "py-1"
            }`}
          >
            View content
          </summary>
          <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-[rgba(17,21,19,0.09)] bg-[#0d1110] p-4 font-mono text-[11px] leading-5 text-[#d7e5dd]">
            {creationExport(item).text}
          </pre>
          {item.kind === "SKILL" && (
            <p className="mt-2 break-words leading-5 text-[#5c635f]">
              Save as SKILL.md inside a skill folder matching its name field,
              then import it into your agent. This download contains only the
              text.
            </p>
          )}
        </details>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        {manifestUrl && (
          <a
            href={`${manifestUrl}?tool=${item.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[rgba(17,21,19,0.12)] bg-white px-3.5 py-2 text-xs font-medium text-[#111513] transition hover:border-[rgba(17,21,19,0.25)] hover:bg-[#f6f5f1]"
          >
            Agent-readable content ↗
          </a>
        )}
        {item.delivery !== "INLINE" && item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0d1110] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#1e2623]"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open / use
          </a>
        )}
        {hasContent && (
          <>
            <button
              type="button"
              onClick={copy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[rgba(17,21,19,0.1)] bg-[#f6f5f1] px-3.5 py-2 text-xs font-medium text-[#111513] transition hover:bg-[#eceae3]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#166534]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}{" "}
              {copied ? "Copied" : "Copy content"}
            </button>
            <button
              type="button"
              onClick={download}
              aria-label={`Download ${item.title}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[rgba(17,21,19,0.1)] bg-white px-3.5 py-2 text-xs font-medium text-[#111513] transition hover:bg-[#f6f5f1]"
            >
              <Download className="h-3.5 w-3.5" /> Download
              {item.kind === "SKILL" ? " Skill" : " content"}
            </button>
          </>
        )}
      </div>

      <span className="sr-only" aria-live="polite">
        {copied ? "Content copied" : ""}
      </span>
      {error && (
        <p role="alert" className="mt-2 text-xs text-[#855814]">
          {error}
        </p>
      )}
    </SpotlightCard>
  );
}

export function AiCreationsSection({
  items,
  isDemo = false,
  manifestUrl,
  evidence = {},
  layout = "card",
}: {
  items: AiCreation[];
  isDemo?: boolean;
  manifestUrl?: string;
  evidence?: CreationEvidenceMap;
  layout?: "card" | "portfolio";
}) {
  if (!items.length) return null;
  const portfolio = layout === "portfolio";

  return (
    <section
      id="creations"
      className={
        portfolio
          ? "scroll-mt-36"
          : "rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6"
      }
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          {portfolio && <p className="eyebrow">BUILT FOR AGENTS</p>}
          <h2
            className={`flex items-center gap-2.5 text-[#111513] ${
              portfolio ? "text-[34px] font-semibold" : "text-base font-semibold"
            }`}
          >
            {!portfolio && <Boxes className="h-5 w-5 text-[#111513]" />}
            Things I’ve made.{" "}
            <span className="mono rounded-full bg-[#eceae3] px-2.5 py-0.5 text-xs font-normal text-[#4d5450]">
              {items.length}
            </span>
          </h2>
          <p className="mt-2 text-xs leading-5 text-[#5c635f]">
            Give your agent this page link to read the purpose, requirements, and
            actual content.
          </p>
          {manifestUrl && (
            <div className="mt-2.5 flex flex-wrap gap-4 text-xs font-medium text-[#166534]">
              <a
                href={manifestUrl}
                className="underline underline-offset-4 hover:text-[#111513]"
              >
                All tools as JSON ↗
              </a>
              <a
                href="/docs"
                className="underline underline-offset-4 hover:text-[#111513]"
              >
                Agent integration guide ↗
              </a>
            </div>
          )}
        </div>
        <span className="rounded-full border border-dashed border-[rgba(17,21,19,0.16)] bg-white px-3 py-1 text-[11px] text-[#5c635f]">
          {isDemo ? "Synthetic example" : "Author-declared · Runtime untested"}
        </span>
      </div>

      <div
        className={`grid gap-5 sm:grid-cols-2 ${
          portfolio ? "items-stretch" : "items-start"
        }`}
      >
        {items.map((item) => (
          <CreationCard
            key={item.id}
            item={item}
            manifestUrl={manifestUrl}
            evidence={evidence[item.id]}
            portfolio={portfolio}
          />
        ))}
      </div>
    </section>
  );
}
