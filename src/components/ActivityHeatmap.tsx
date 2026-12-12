"use client";

import React, { useState } from "react";
import type { ActivityScoreBreakdown, HeatmapCell } from "@/lib/activity";
import { Flame, Calendar, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";

const LEVEL_COLORS_COMBINED: Record<number, string> = {
  0: "bg-[#e6ece7] border-[#dae2dc]",
  1: "bg-[#cbe5d5] border-[#b9d9c5]",
  2: "bg-[#86c59f] border-[#73b68d]",
  3: "bg-[#348a5b] border-[#2c7a4f]",
  4: "bg-[#166534] border-[#12542b]",
};

const LEVEL_COLORS_GITHUB: Record<number, string> = {
  0: "bg-[#e6ece7] border-[#dae2dc]",
  1: "bg-[#cbe5d5] border-[#b9d9c5]",
  2: "bg-[#86c59f] border-[#73b68d]",
  3: "bg-[#348a5b] border-[#2c7a4f]",
  4: "bg-[#166534] border-[#12542b]",
};

export function ActivityHeatmapSection({
  visibleScore,
  visibleHeatmap,
  scoreBreakdown,
  currentStreak,
  activeDays30d,
  heatmap,
}: {
  visibleScore: boolean;
  visibleHeatmap: boolean;
  scoreBreakdown: ActivityScoreBreakdown;
  currentStreak: number;
  activeDays30d: number;
  heatmap: {
    weeks: HeatmapCell[][];
    totalCombined: number;
    totalGithub: number;
  };
}) {
  const [mode, setMode] = useState<"combined" | "github">("combined");
  const [showFormula, setShowFormula] = useState(false);
  const [hoverCell, setHoverCell] = useState<HeatmapCell | null>(null);

  if (!visibleScore && !visibleHeatmap) return null;

  const palette =
    mode === "combined" ? LEVEL_COLORS_COMBINED : LEVEL_COLORS_GITHUB;

  return (
    <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {visibleScore && (
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#bddcc9] bg-[#e6f4ec]">
              <span className="text-2xl font-bold tracking-tight text-[#166534]">
                {scoreBreakdown.totalScore}
              </span>
              <span className="absolute -bottom-1.5 rounded-full border border-[#dcdcdc] bg-white px-1.5 text-[10px] font-medium text-[#666]">
                / 100
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#111]">
                  AI activity score
                </h2>
                <button
                  type="button"
                  onClick={() => setShowFormula((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#dcdcdc] bg-[#f7f7f7] px-2.5 py-0.5 text-xs text-[#333] transition hover:border-[#bbb] hover:bg-[#efefef]"
                >
                  <HelpCircle className="h-3 w-3 text-[#2d5d41]" />
                  <span>Transparent formula</span>
                  {showFormula ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-[#666]">
                A transparent score combining tool connections, open-source contributions, Hugging Face activity, and consistency.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#e6e6e6] bg-[#fafafa] px-3.5 py-2">
            <Flame className="h-4 w-4 text-[#7d581c]" />
            <div>
              <div className="text-sm font-semibold text-[#111]">
                {currentStreak} days
              </div>
              <div className="text-[11px] text-[#666]">Current streak</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#e6e6e6] bg-[#fafafa] px-3.5 py-2">
            <Calendar className="h-4 w-4 text-[#2d5d41]" />
            <div>
              <div className="text-sm font-semibold text-[#111]">
                {activeDays30d} / 30 days
              </div>
              <div className="text-[11px] text-[#666]">Active in the last 30 days</div>
            </div>
          </div>
        </div>
      </div>

      {visibleScore && showFormula && (
        <div className="mt-4 rounded-xl border border-[#e4e4e4] bg-[#fafafa] p-4 text-xs text-[#333]">
          <div className="mb-2.5 font-medium text-[#2d5d41]">
            Scoring formula: {scoreBreakdown.formulaSummary}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-[#e6e6e6] bg-white p-3">
              <div className="flex justify-between font-medium text-[#111]">
                <span>1. AI tool exploration (up to 25 points)</span>
                <span className="text-[#2d5d41]">
                  {scoreBreakdown.toolsScore} pts
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#666]">
                {scoreBreakdown.details.toolsFormula}
              </p>
            </div>
            <div className="rounded-lg border border-[#e6e6e6] bg-white p-3">
              <div className="flex justify-between font-medium text-[#111]">
                <span>2. GitHub &amp; open-source AI (up to 35 points)</span>
                <span className="text-[#2d5d41]">
                  {scoreBreakdown.githubScore} pts
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#666]">
                {scoreBreakdown.details.githubFormula}
              </p>
            </div>
            <div className="rounded-lg border border-[#e6e6e6] bg-white p-3">
              <div className="flex justify-between font-medium text-[#111]">
                <span>3. Hugging Face community (up to 15 points)</span>
                <span className="text-[#2d5d41]">
                  {scoreBreakdown.hfScore} pts
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#666]">
                {scoreBreakdown.details.hfFormula}
              </p>
            </div>
            <div className="rounded-lg border border-[#e6e6e6] bg-white p-3">
              <div className="flex justify-between font-medium text-[#111]">
                <span>4. Recent consistency (up to 25 points)</span>
                <span className="text-[#2d5d41]">
                  {scoreBreakdown.consistencyScore} pts
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#666]">
                {scoreBreakdown.details.consistencyFormula}
              </p>
            </div>
          </div>
        </div>
      )}

      {visibleHeatmap && (
        <div className="mt-5 border-t border-[#ececec] pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#555]">
              {mode === "combined" ? (
                <span>
                  Recorded over the past year:{" "}
                  <strong className="text-[#111]">{heatmap.totalCombined}</strong>{" "}
                  AI activities, combining GitHub contributions, MCP verification, and Hugging Face releases
                </span>
              ) : (
                <span>
                  Over the past year:{" "}
                  <strong className="text-[#111]">{heatmap.totalGithub}</strong>{" "}
                  public GitHub contributions
                </span>
              )}
            </div>

            <div className="inline-flex rounded-lg bg-[#e7e7e7] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode("combined")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  mode === "combined"
                    ? "bg-white text-[#111] shadow-sm"
                    : "text-[#666] hover:text-[#111]"
                }`}
              >
                Combined activity
              </button>
              <button
                type="button"
                onClick={() => setMode("github")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  mode === "github"
                    ? "bg-white text-[#111] shadow-sm"
                    : "text-[#666] hover:text-[#111]"
                }`}
              >
                GitHub only
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="inline-flex min-w-max gap-[3px]">
              <div className="mr-1 flex flex-col justify-between py-[2px] text-[10px] text-[#777]">
                <span>Sun</span>
                <span>Tue</span>
                <span>Thu</span>
                <span>Sat</span>
              </div>
              {heatmap.weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell) => {
                    const lv =
                      mode === "combined"
                        ? cell.combinedLevel
                        : cell.githubLevel;
                    return (
                      <button
                        type="button"
                        key={cell.date}
                        onMouseEnter={() => setHoverCell(cell)}
                        onFocus={() => setHoverCell(cell)}
                        onClick={() => setHoverCell(cell)}
                        className={`h-[11px] w-[11px] rounded-[2px] border transition-transform hover:scale-125 ${palette[lv]}`}
                        aria-label={`${cell.date}: GitHub ${cell.githubCount}, Tool connections ${cell.toolVerifyCount}, HF releases ${cell.hfPublishCount}`}
                        title={`${cell.date}: GitHub ${cell.githubCount} · Tool connections ${cell.toolVerifyCount} · HF releases ${cell.hfPublishCount}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#666]">
            <div className="min-h-[16px]">
              {hoverCell ? (
                <span>
                  <strong className="text-[#111]">{hoverCell.date}</strong> —{" "}
                  GitHub contributions: {hoverCell.githubCount}, MCP tool connections:{" "}
                  {hoverCell.toolVerifyCount}, Hugging Face releases:{" "}
                  {hoverCell.hfPublishCount}
                </span>
              ) : (
                <span>Select or hover over a day to see its activity sources</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lv) => (
                <span
                  key={lv}
                  className={`inline-block h-[10px] w-[10px] rounded-[2px] border ${palette[lv]}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
