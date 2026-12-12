"use client";

import React from "react";
import { Plus, X } from "lucide-react";

const INPUT_CLASS =
  "w-full rounded-xl border border-[rgba(17,21,19,0.12)] bg-[#f6f5f1] px-3.5 py-2.5 text-sm text-[#111513] outline-none transition focus:border-[#166534] focus:bg-white focus:ring-2 focus:ring-[#10b981]/20";

const SMALL_INPUT_CLASS =
  "rounded-lg border border-[#dcdcdc] bg-white px-3 py-2 text-xs text-[#111] outline-none transition focus:border-[#111]";

const VISIBILITY_OPTIONS: Array<[string, string]> = [
  ["showActivityScore", "Show AI activity score"],
  ["showHeatmap", "Show activity heatmap"],
  ["showToolsWall", "Show AI toolkit"],
  ["showSelfReportedTools", "Show self-reported tools"],
  ["showGithub", "Show GitHub contributions"],
  ["showMcpServices", "Show published MCP servers separately"],
  ["showHuggingFace", "Show Hugging Face"],
  ["showSocials", "Show connected social accounts"],
  ["showBio", "Show bio"],
  ["showCity", "Show location"],
  ["showSpecialties", "Show specialties"],
  ["showCurrentStatus", "Show work status"],
  ["showProducts", "Show independent projects"],
  ["showCreations", "Show my agent creations"],
  ["showServices", "Show services & pricing"],
  ["showUsageStats", "Show anonymous reader-days"],
  ["showDiscoverScore", "Show agent discoverability scorecard"],
  ["allowAgentRead", "Allow agents to read my public page and tools"],
  ["showAwards", "Show hackathon awards"],
];

export type ProductItem = { name: string; url: string; description?: string };
export type AwardItem = {
  event: string;
  award: string;
  project?: string;
  year?: string;
};

export function ProfileFormSection({
  username,
  saving,
  onSubmit,
  displayName,
  setDisplayName,
  currentStatus,
  setCurrentStatus,
  city,
  setCity,
  linkedinUrl,
  setLinkedinUrl,
  bio,
  setBio,
  specialtiesText,
  setSpecialtiesText,
  products,
  setProducts,
  awards,
  setAwards,
  visibility,
  onToggleVis,
}: {
  username: string;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  displayName: string;
  setDisplayName: (v: string) => void;
  currentStatus: string;
  setCurrentStatus: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  linkedinUrl: string;
  setLinkedinUrl: (v: string) => void;
  bio: string;
  setBio: (v: string) => void;
  specialtiesText: string;
  setSpecialtiesText: (v: string) => void;
  products: ProductItem[];
  setProducts: (v: ProductItem[]) => void;
  awards: AwardItem[];
  setAwards: (v: AwardItem[]) => void;
  visibility: Record<string, boolean>;
  onToggleVis: (key: string) => void;
}) {
  return (
    <form
      id="profile-editor"
      onSubmit={onSubmit}
      className="scroll-mt-28 space-y-5 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-[#111]">
            Your profile &amp; visibility
          </h2>
          <p className="mt-1 text-xs text-[#666]">
            Everything you enter here is labeled as self-reported on your public page.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="btn black !min-h-[40px] !px-5 !py-2 !text-xs disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="dash-display-name"
            className="mb-1.5 block text-xs font-medium text-[#444]"
          >
            Display name
          </label>
          <input
            id="dash-display-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="dash-work-status"
            className="mb-1.5 block text-xs font-medium text-[#444]"
          >
            Work status (self-reported)
          </label>
          <select
            id="dash-work-status"
            value={currentStatus}
            onChange={(e) => setCurrentStatus(e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="HIDDEN">Hide status</option>
            <option value="HIRING">Hiring AI talent</option>
            <option value="OPEN_TO_GIGS">
              Open to consulting / independent work
            </option>
            <option value="JOB_SEEKING">Looking for an AI role</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="dash-city"
            className="mb-1.5 block text-xs font-medium text-[#444]"
          >
            Location (self-reported)
          </label>
          <input
            id="dash-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. London / Singapore / Remote"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="dash-linkedin"
            className="mb-1.5 block text-xs font-medium text-[#444]"
          >
            LinkedIn profile URL (shown with your LinkedIn connection)
          </label>
          <input
            id="dash-linkedin"
            type="url"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://www.linkedin.com/in/yourname"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="dash-bio"
            className="block text-xs font-medium text-[#444]"
          >
            Bio (self-reported)
          </label>
          <span className="text-[11px] text-[#777]">
            {bio.length} chars
          </span>
        </div>
        <textarea
          id="dash-bio"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor="dash-specialties"
          className="mb-1.5 block text-xs font-medium text-[#444]"
        >
          Specialties (comma-separated, self-reported)
        </label>
        <input
          id="dash-specialties"
          type="text"
          value={specialtiesText}
          onChange={(e) => setSpecialtiesText(e.target.value)}
          placeholder="MCP Servers, AI Agents, RAG, Next.js"
          className={INPUT_CLASS}
        />
      </div>

      <details className="rounded-xl border border-[#e6e6e6] bg-[#fafafa]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-medium text-[#222] hover:text-[#111]">
          <span>Projects, awards &amp; privacy</span>
          <span className="text-[#666]" aria-hidden="true">
            +
          </span>
        </summary>

        <div className="space-y-5 border-t border-[#e6e6e6] p-4">
          {/* Product Links */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#222]">
                Project links (self-reported)
              </span>
              <button
                type="button"
                onClick={() =>
                  setProducts([
                    ...products,
                    { name: "", url: "", description: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2d5d41] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add project
              </button>
            </div>
            {products.map((p, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-3">
                <input
                  aria-label={`Project ${idx + 1} name`}
                  placeholder="Project name"
                  value={p.name}
                  onChange={(e) => {
                    const next = [...products];
                    next[idx] = { ...p, name: e.target.value };
                    setProducts(next);
                  }}
                  className={SMALL_INPUT_CLASS}
                />
                <input
                  aria-label={`Project ${idx + 1} URL`}
                  placeholder="https://..."
                  value={p.url}
                  onChange={(e) => {
                    const next = [...products];
                    next[idx] = { ...p, url: e.target.value };
                    setProducts(next);
                  }}
                  className={SMALL_INPUT_CLASS}
                />
                <div className="flex gap-2">
                  <input
                    aria-label={`Project ${idx + 1} description`}
                    placeholder="One-line description"
                    value={p.description || ""}
                    onChange={(e) => {
                      const next = [...products];
                      next[idx] = { ...p, description: e.target.value };
                      setProducts(next);
                    }}
                    className={`flex-1 ${SMALL_INPUT_CLASS}`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove project ${idx + 1}`}
                    onClick={() =>
                      setProducts(products.filter((_, i) => i !== idx))
                    }
                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[#e2e2e2] bg-white text-[#666] hover:border-[#efd1d4] hover:text-[#a92f39]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Hackathon Awards */}
          <div className="space-y-2.5 border-t border-[#e6e6e6] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#222]">
                Hackathon awards (self-reported)
              </span>
              <button
                type="button"
                onClick={() =>
                  setAwards([
                    ...awards,
                    { event: "", award: "", project: "", year: "2026" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2d5d41] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add award
              </button>
            </div>
            {awards.map((aw, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-4">
                <input
                  aria-label={`Award ${idx + 1} event name`}
                  placeholder="Event name"
                  value={aw.event}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, event: e.target.value };
                    setAwards(next);
                  }}
                  className={SMALL_INPUT_CLASS}
                />
                <input
                  aria-label={`Award ${idx + 1} title`}
                  placeholder="Award (e.g. First place)"
                  value={aw.award}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, award: e.target.value };
                    setAwards(next);
                  }}
                  className={SMALL_INPUT_CLASS}
                />
                <input
                  aria-label={`Award ${idx + 1} project`}
                  placeholder="Project name"
                  value={aw.project || ""}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, project: e.target.value };
                    setAwards(next);
                  }}
                  className={SMALL_INPUT_CLASS}
                />
                <div className="flex gap-2">
                  <input
                    aria-label={`Award ${idx + 1} year`}
                    placeholder="Year"
                    value={aw.year || ""}
                    onChange={(e) => {
                      const next = [...awards];
                      next[idx] = { ...aw, year: e.target.value };
                      setAwards(next);
                    }}
                    className={`flex-1 ${SMALL_INPUT_CLASS}`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove award ${idx + 1}`}
                    onClick={() => setAwards(awards.filter((_, i) => i !== idx))}
                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[#e2e2e2] bg-white text-[#666] hover:border-[#efd1d4] hover:text-[#a92f39]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Granular Visibility Toggles */}
          <div className="border-t border-[#e6e6e6] pt-4">
            <h3 className="mb-3 text-xs font-semibold text-[#222]">
              Visibility settings (hidden fields will not appear at /u/{username})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {VISIBILITY_OPTIONS.map(([key, label]) => (
                <label
                  key={key}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#e4e4e4] bg-white px-3 py-2 text-xs text-[#333] transition hover:border-[#bbb]"
                >
                  <input
                    type="checkbox"
                    checked={visibility[key] !== false}
                    onChange={() => onToggleVis(key)}
                    className="h-4 w-4 shrink-0 accent-[#111]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </details>
    </form>
  );
}
