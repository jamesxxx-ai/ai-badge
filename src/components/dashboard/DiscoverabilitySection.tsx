"use client";

import Link from "next/link";
import { CopyShareLink } from "@/components/CopyShareLink";
import type { computeDiscoverability } from "@/lib/discoverability";

export function DiscoverabilitySection({
  username,
  discoverability,
  visibility,
  onToggleDiscoverable,
}: {
  username: string;
  discoverability?: ReturnType<typeof computeDiscoverability>;
  visibility: Record<string, boolean>;
  onToggleDiscoverable: () => void;
}) {
  const showScoreShare =
    visibility.discoverable &&
    visibility.allowAgentRead &&
    visibility.showDiscoverScore !== false;

  return (
    <section
      id="discovery-editor"
      className="scroll-mt-28 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-[#111]">
            Let agents discover you
          </h2>
          <p className="mt-1 text-xs text-[#666]">
            Opt-in people search for agents, calculated from saved public fields only.
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            visibility.discoverable === true
              ? "border-[#c9ded0] bg-[#e5f0e9] text-[#2d5d41]"
              : "border-[#dcdcdc] bg-[#f4f4f4] text-[#666]"
          }`}
        >
          {visibility.discoverable === true ? "Opted in" : "Off by default"}
        </span>
      </div>

      {discoverability && (
        <div className="my-4 rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-4">
          <div className="flex items-center justify-between gap-2 text-sm font-medium text-[#111]">
            <span>Agent discoverability: {discoverability.score}/100</span>
            <span className="mono text-xs text-[#2d5d41]">
              {discoverability.score}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Agent discoverability score"
            aria-valuenow={discoverability.score}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#e6e6e6]"
          >
            <div
              className="h-full rounded-full bg-[#2d5d41]"
              style={{ width: `${discoverability.score}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs leading-5 text-[#666]">
            {discoverability.note}
          </p>
          {discoverability.nextSteps.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-[#444]">
              {discoverability.nextSteps.slice(0, 4).map((s) => (
                <li key={s.action}>
                  · {s.action} <span className="text-[#2d5d41]">+{s.points}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="my-3 text-xs leading-6 text-[#555]">
        Off by default. Search may show your name, public biography, skills,
        service count, verification summary, and availability. Enable agent
        reading and publish a biography or skills first. Turning this off
        prevents future search results but cannot recall downloaded content.
        Anyone with your link can still visit your public page; noindex is a
        request to search engines.
      </p>

      <label className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#e4e4e4] bg-[#fafafa] px-3.5 py-2 text-xs font-medium text-[#111]">
        <input
          type="checkbox"
          checked={visibility.discoverable === true}
          onChange={onToggleDiscoverable}
          className="h-4 w-4 accent-[#111]"
        />
        <span>Allow discovery by need</span>
      </label>

      {showScoreShare && (
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#ececec] pt-4 text-xs">
          <CopyShareLink url={`/u/${username}/score`} />
          <Link
            href={`/u/${username}/score`}
            className="font-medium text-[#2d5d41] underline underline-offset-4 hover:text-[#111]"
          >
            View and share your discoverability score →
          </Link>
        </div>
      )}
    </section>
  );
}
