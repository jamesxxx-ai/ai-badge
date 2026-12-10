"use client";

import React, { useState } from "react";
import type { ActivityScoreBreakdown, HeatmapCell } from "@/lib/activity";
import { Flame, Calendar, HelpCircle, ChevronDown, ChevronUp } from "lucide-react";

const LEVEL_COLORS_COMBINED: Record<number, string> = {
  0: "bg-slate-800/75 border-slate-800",
  1: "bg-emerald-950 border-emerald-900/80",
  2: "bg-emerald-700/80 border-emerald-600/60",
  3: "bg-emerald-500 border-emerald-400/60",
  4: "bg-emerald-300 border-emerald-200",
};

const LEVEL_COLORS_GITHUB: Record<number, string> = {
  0: "bg-slate-800/75 border-slate-800",
  1: "bg-green-950 border-green-900/80",
  2: "bg-green-700/80 border-green-600/60",
  3: "bg-green-500 border-green-400/60",
  4: "bg-green-400 border-green-300",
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
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6 backdrop-blur">
      {/* Top Row: Score + Streak + 30d Active */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {visibleScore && (
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10">
              <span className="text-2xl font-bold tracking-tight text-emerald-300">
                {scoreBreakdown.totalScore}
              </span>
              <span className="absolute -bottom-1.5 rounded-full bg-slate-900 px-1.5 text-[10px] font-medium text-slate-400 border border-slate-700">
                / 100
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  AI activity score
                </h2>
                <button
                  type="button"
                  onClick={() => setShowFormula((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-300 hover:border-slate-600 hover:text-white transition"
                >
                  <HelpCircle className="h-3 w-3 text-cyan-400" />
                  <span>Transparent formula</span>
                  {showFormula ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                A transparent score combining tool connections, open-source contributions, Hugging Face activity, and consistency.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
            <Flame className="h-4 w-4 text-amber-400" />
            <div>
              <div className="text-sm font-semibold text-white">
                {currentStreak} days
              </div>
              <div className="text-[11px] text-slate-400">Current streak</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
            <Calendar className="h-4 w-4 text-cyan-400" />
            <div>
              <div className="text-sm font-semibold text-white">
                {activeDays30d} / 30 days
              </div>
              <div className="text-[11px] text-slate-400">Active in the last 30 days</div>
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Formula Drawer */}
      {visibleScore && showFormula && (
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-300">
          <div className="mb-2 font-medium text-emerald-300">
            Scoring formula:{scoreBreakdown.formulaSummary}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
              <div className="flex justify-between font-medium text-white">
                <span>1. AI tool exploration (up to 25 points)</span>
                <span className="text-emerald-400">
                  {scoreBreakdown.toolsScore} points
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-mono">
                {scoreBreakdown.details.toolsFormula}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
              <div className="flex justify-between font-medium text-white">
                <span>2. GitHub and open-source AI contributions (up to 35 points)</span>
                <span className="text-emerald-400">
                  {scoreBreakdown.githubScore} points
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-mono">
                {scoreBreakdown.details.githubFormula}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
              <div className="flex justify-between font-medium text-white">
                <span>3. Hugging Face community (up to 15 points)</span>
                <span className="text-emerald-400">
                  {scoreBreakdown.hfScore} points
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-mono">
                {scoreBreakdown.details.hfFormula}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
              <div className="flex justify-between font-medium text-white">
                <span>4. Recent consistency (up to 25 points)</span>
                <span className="text-emerald-400">
                  {scoreBreakdown.consistencyScore} points
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 font-mono">
                {scoreBreakdown.details.consistencyFormula}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Heatmap Grid */}
      {visibleHeatmap && (
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300">
              {mode === "combined" ? (
                <span>
                  Recorded over the past year:{" "}
                  <strong className="text-white">{heatmap.totalCombined}</strong>{" "}
                  AI activities, combining GitHub contributions, MCP verification, and Hugging Face releases
                </span>
              ) : (
                <span>
                  Over the past year:{" "}
                  <strong className="text-white">{heatmap.totalGithub}</strong>{" "}
                  public GitHub contributions
                </span>
              )}
            </div>

            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode("combined")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  mode === "combined"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Combined activity
              </button>
              <button
                type="button"
                onClick={() => setMode("github")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  mode === "github"
                    ? "bg-green-500/20 text-green-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                GitHub only
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-[3px] min-w-max">
              <div className="mr-1 flex flex-col justify-between py-[2px] text-[10px] text-slate-500">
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
                      <div
                        key={cell.date}
                        onMouseEnter={() => setHoverCell(cell)}
                        onMouseLeave={() => setHoverCell(null)}
                        className={`h-[11px] w-[11px] rounded-[2px] border transition-transform hover:scale-125 ${palette[lv]}`}
                        title={`${cell.date}：GitHub ${cell.githubCount} · Tool connections ${cell.toolVerifyCount} · HF releases ${cell.hfPublishCount}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="min-h-[16px]">
              {hoverCell ? (
                <span>
                  <strong className="text-slate-200">{hoverCell.date}</strong> —{" "}
                  GitHub contributions: {hoverCell.githubCount}, MCP tool connections:{" "}
                  {hoverCell.toolVerifyCount}, Hugging Face releases:{" "}
                  {hoverCell.hfPublishCount}
                </span>
              ) : (
                <span>Hover over a day to see its activity sources</span>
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
