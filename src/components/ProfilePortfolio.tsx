"use client";

import { useState } from "react";
import {
  BookOpen,
  Copy,
  FileJson,
  Image as ImageIcon,
  MapPin,
  Share2,
  ShieldCheck,
} from "lucide-react";
import type { PublicProfile } from "@/lib/profile-loader";
import type { HeatmapCell } from "@/lib/activity";
import { summarizeVerification } from "@/lib/verification-summary";
import { Reveal, ScrollProgressBar } from "./MotionPrimitives";
import { DemoProvenanceContext } from "./ProvenanceBadge";
import { AiCreationsSection } from "./AiCreationsSection";
import { ServicesSection } from "./ServicesSection";
import { ProfileShowcaseCard } from "./ProfileShowcaseCard";
import { ActivityHeatmapSection } from "./ActivityHeatmap";

const HEAT_COLORS = ["#e6ece7", "#cbe5d5", "#86c59f", "#348a5b", "#166534"];

const STATUS_META: Record<
  string,
  { label: string; className: string; dotClass?: string } | undefined
> = {
  HIRING: {
    label: "Hiring",
    className: "border-[#ead9b7] bg-[#fcf8ee] text-[#855814]",
  },
  OPEN_TO_GIGS: {
    label: "Open to collaboration",
    className: "border-[#bddcc9] bg-[#e6f4ec] text-[#166534]",
    dotClass: "bg-[#10b981]",
  },
  JOB_SEEKING: {
    label: "Exploring opportunities",
    className: "border-[#cbd7e2] bg-[#ebf1f6] text-[#2f4b61]",
  },
};

export function ProfilePortfolio({
  data: p,
  appBaseUrl,
}: {
  data: PublicProfile;
  appBaseUrl: string;
}) {
  const demo = p.user.id === "public-demo";
  const v = summarizeVerification(p);
  const u = encodeURIComponent(p.user.username);
  const url = `${appBaseUrl.replace(/\/$/, "")}/u/${u}`;
  const agent = `/u/${u}/agent.md`;
  const manifest = `/api/v1/u/${u}/agent.json`;

  const [mode, setMode] = useState<"combined" | "github">("combined");
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);
  const [message, setMessage] = useState("");

  const activity = p.activity.visibleHeatmap || p.activity.visibleScore;
  const evidence =
    p.toolsWall.visible ||
    Boolean(
      p.github ||
        p.huggingFace ||
        p.socials.length ||
        p.selfReported.productLinks.length ||
        p.selfReported.hackathonAwards.length
    );

  const statusBadge = STATUS_META[p.selfReported.currentStatus];
  const readerDays30d = Object.values(p.creationEvidence).reduce(
    (n, e) => n + (e.usage?.readerDays30d || 0),
    0
  );

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Link copied.");
    } catch {
      setMessage("Please open the link and copy it from your address bar.");
    }
  }

  return (
    <DemoProvenanceContext.Provider value={demo}>
      <ScrollProgressBar />
      <div className="profile-portfolio">
        <Reveal immediate>
          <section id="overview" className="profile-passport">
            <img
              src="/images/creative/hero-portal.jpg"
              alt=""
              aria-hidden="true"
              className="passport-art-halo hidden sm:block"
            />
            <div className="profile-intro">
              <div className="profile-person min-w-0">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <p className="eyebrow !mb-0">
                    PERSONAL HOME{demo ? " / SYNTHETIC EXAMPLE" : ""}
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bddcc9] bg-[#e6f4ec] px-2.5 py-0.5 text-[11px] font-medium text-[#166534]">
                    <ShieldCheck className="h-3 w-3" />
                    <span>
                      {v.verifiedCount} verified · {v.mcpConnections} MCP
                    </span>
                  </span>
                </div>

                <div className="person-title">
                  {p.user.avatarUrl && !demo ? (
                    <img
                      className="avatar large object-cover"
                      src={p.user.avatarUrl}
                      alt=""
                    />
                  ) : (
                    <div className="avatar large" aria-hidden="true">
                      {p.user.displayName.slice(0, 1)}
                      <span>·</span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <h1 className="min-w-0 break-words">
                      {p.user.displayName}
                    </h1>
                    <p className="mono mt-1.5 text-xs text-[#5c635f]">
                      here / @{p.user.username}
                    </p>
                  </div>
                </div>

                {p.selfReported.bio && (
                  <p className="profile-bio whitespace-pre-wrap break-words">
                    {p.selfReported.bio}
                  </p>
                )}

                {(p.selfReported.city ||
                  statusBadge ||
                  p.selfReported.specialties.length > 0) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {statusBadge && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusBadge.className}`}
                      >
                        {statusBadge.dotClass && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                            aria-hidden="true"
                          />
                        )}
                        {statusBadge.label}
                      </span>
                    )}
                    {p.selfReported.city && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(17,21,19,0.09)] bg-[#f6f5f1] px-3 py-1 text-xs text-[#37403b]">
                        <MapPin className="h-3 w-3 text-[#5c635f]" />
                        <span>{p.selfReported.city}</span>
                      </span>
                    )}
                    {p.selfReported.specialties.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#eceae3] px-3 py-1 text-xs font-medium text-[#37403b]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {(p.selfReported.bio ||
                  p.selfReported.city ||
                  p.selfReported.specialties.length > 0 ||
                  Boolean(statusBadge)) && (
                  <p className="fine mt-3">Profile details are self-reported.</p>
                )}
              </div>

              <div className="profile-actions">
                <a className="btn black" href="#creations">
                  Explore creations <span aria-hidden="true">↗</span>
                </a>
                {p.visibility.allowAgentRead && (
                  <a className="btn soft" href={agent}>
                    Read with an agent <span aria-hidden="true">↗</span>
                  </a>
                )}

                <details className="agent-options">
                  <summary>
                    <span>Share &amp; reading options</span>
                    <span aria-hidden="true">+</span>
                  </summary>
                  <div className="profile-options-menu">
                    {p.visibility.allowAgentRead && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            copy(appBaseUrl.replace(/\/$/, "") + agent)
                          }
                        >
                          <span>Copy agent link</span>
                          <Copy className="h-3.5 w-3.5 text-[#5c635f]" />
                        </button>
                        <a href={manifest}>
                          <span>Creations JSON</span>
                          <FileJson className="h-3.5 w-3.5 text-[#5c635f]" />
                        </a>
                        <a href="/docs/mcp">
                          <span>MCP documentation</span>
                          <BookOpen className="h-3.5 w-3.5 text-[#5c635f]" />
                        </a>
                      </>
                    )}
                    <button type="button" onClick={() => copy(url)}>
                      <span>Copy page link</span>
                      <Copy className="h-3.5 w-3.5 text-[#5c635f]" />
                    </button>
                    <a
                      href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                        `${p.user.displayName} on Here`
                      )}&url=${encodeURIComponent(url)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Share on X</span>
                      <Share2 className="h-3.5 w-3.5 text-[#5c635f]" />
                    </a>
                    <a
                      href={`/u/${u}/opengraph-image`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Share image</span>
                      <ImageIcon className="h-3.5 w-3.5 text-[#5c635f]" />
                    </a>
                  </div>
                </details>

                {!p.visibility.allowAgentRead && (
                  <p className="fine">Agent API access is not enabled.</p>
                )}
                {demo && (
                  <span className="fine">
                    Synthetic profile, creations, services and records.
                    <br />
                    Not accepting real commissions.
                  </span>
                )}
                <p role="status" className="fine">
                  {message}
                </p>
              </div>
            </div>
          </section>
        </Reveal>

        <nav className="section-nav" aria-label="Profile sections">
          {activity && <a href="#activity">Activity</a>}
          <a href="#creations">
            Creations <small>{p.selfReported.creations.length}</small>
          </a>
          {p.services.length > 0 && (
            <a href="#services">
              Collaborate <small>{p.services.length}</small>
            </a>
          )}
          {evidence && <a href="#evidence">About &amp; sources</a>}
        </nav>

        {activity && (
          <Reveal>
            <section id="activity" className="profile-section">
              <div className="section-title">
                <div>
                  <p className="eyebrow">KEEP BUILDING</p>
                  <h2>A work in progress.</h2>
                </div>
                {p.activity.visibleHeatmap && (
                  <div
                    className="segmented"
                    role="group"
                    aria-label="Activity source"
                  >
                    <button
                      type="button"
                      aria-pressed={mode === "combined"}
                      onClick={() => setMode("combined")}
                    >
                      All activity
                    </button>
                    <button
                      type="button"
                      aria-pressed={mode === "github"}
                      onClick={() => setMode("github")}
                    >
                      GitHub
                    </button>
                  </div>
                )}
              </div>

              {p.activity.visibleHeatmap && (
                <div className="activity">
                  <div className="activity-metrics">
                    <span>
                      <strong>{p.activity.activeDays30d}</strong>Active days in the last 30 days
                    </span>
                    <span>
                      <strong>{p.activity.currentStreak}</strong>Day streak
                    </span>
                    {demo && <span className="fine">Synthetic activity</span>}
                  </div>

                  <div className="heat-scroll">
                    <div
                      className="heat"
                      role="img"
                      aria-label={
                        demo
                          ? "Synthetic example activity heatmap"
                          : "Public activity heatmap"
                      }
                    >
                      {p.activity.heatmap.weeks.flat().map((c) => {
                        const lv =
                          mode === "github" ? c.githubLevel : c.combinedLevel;
                        const isSelected = selectedCell?.date === c.date;
                        return (
                          <button
                            type="button"
                            key={c.date}
                            className="heat-cell-btn"
                            data-selected={isSelected ? "true" : undefined}
                            style={{
                              background: HEAT_COLORS[lv] || HEAT_COLORS[0],
                            }}
                            onMouseEnter={() => setSelectedCell(c)}
                            onFocus={() => setSelectedCell(c)}
                            onClick={() => setSelectedCell(c)}
                            aria-label={`${c.date}: GitHub ${c.githubCount}, Tool connections ${c.toolVerifyCount}, HF releases ${c.hfPublishCount}`}
                            title={`${c.date}: GitHub ${c.githubCount} · Tool connections ${c.toolVerifyCount} · HF releases ${c.hfPublishCount}${
                              demo ? " · Synthetic" : ""
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="heat-bottom">
                    <span className="inline-flex items-center rounded-lg border border-[rgba(17,21,19,0.08)] bg-[#f6f5f1] px-3 py-1.5 text-xs">
                      {selectedCell ? (
                        <>
                          <strong className="mono mr-1.5 font-medium text-[#111513]">
                            {selectedCell.date}
                          </strong>
                          <span>
                            · GitHub {selectedCell.githubCount} · Tool
                            connections {selectedCell.toolVerifyCount} · HF
                            releases {selectedCell.hfPublishCount}
                            {demo ? " · Synthetic" : ""}
                          </span>
                        </>
                      ) : (
                        "Select a day to inspect activity sources."
                      )}
                    </span>
                    <span className="legend">
                      Less{" "}
                      {HEAT_COLORS.map((c) => (
                        <i key={c} style={{ background: c }} />
                      ))}{" "}
                      More
                    </span>
                  </div>
                </div>
              )}

              {p.activity.visibleScore && (
                <details className="mt-4 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white px-5 py-3 shadow-[0_1px_2px_rgba(17,21,19,0.03)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-1 text-xs font-medium text-[#37403b] hover:text-[#111513]">
                    <span>
                      Activity score &amp; transparent formula ·{" "}
                      {p.activity.scoreBreakdown.totalScore}/100
                    </span>
                    <span aria-hidden="true" className="text-base text-[#5c635f]">
                      +
                    </span>
                  </summary>
                  <div className="pt-4">
                    <ActivityHeatmapSection
                      {...p.activity}
                      visibleHeatmap={false}
                    />
                  </div>
                </details>
              )}
            </section>
          </Reveal>
        )}

        <Reveal>
          <div className="profile-section">
            {p.selfReported.creations.length ? (
              <AiCreationsSection
                layout="portfolio"
                items={p.selfReported.creations}
                isDemo={demo}
                evidence={p.creationEvidence}
                manifestUrl={p.visibility.allowAgentRead ? manifest : undefined}
              />
            ) : (
              <section id="creations">
                <p className="eyebrow">BUILT FOR AGENTS</p>
                <h2>Things I’ve made.</h2>
                <p className="body-copy">No public creations yet.</p>
              </section>
            )}
          </div>
        </Reveal>

        {p.services.length > 0 && (
          <Reveal>
            <div className="profile-section">
              <ServicesSection
                layout="portfolio"
                items={p.services}
                isDemo={demo}
              />
            </div>
          </Reveal>
        )}

        {evidence && (
          <Reveal>
            <section id="evidence" className="profile-section">
              <div className="about-grid">
                <div>
                  <p className="eyebrow">CONTEXT &amp; SOURCES</p>
                  <h2>
                    Every detail.
                    <br />A clear source.
                  </h2>
                  <p className="body-copy">
                    Bios and services are self-reported. Account ownership and
                    tool connections are labeled separately.
                    {demo
                      ? " This synthetic example does not represent real verification."
                      : ""}
                  </p>
                </div>
                <div className="source-list">
                  <div>
                    <span>Bio, services and creations</span>
                    <strong>Self-reported</strong>
                  </div>
                  <div>
                    <span>OAuth-verified accounts</span>
                    <strong>{v.verifiedCount}</strong>
                  </div>
                  <div>
                    <span>MCP connections</span>
                    <strong>
                      {v.mcpConnections}
                      {demo ? " · Synthetic" : ""}
                    </strong>
                  </div>
                  {p.visibility.showUsageStats && !demo && (
                    <div>
                      <span>Anonymous reader-days (30d)</span>
                      <strong>{readerDays30d}</strong>
                    </div>
                  )}
                </div>
              </div>

              <details className="evidence-details">
                <summary>
                  <span>Full contributions &amp; evidence</span>
                  <span className="plus" aria-hidden="true">
                    +
                  </span>
                </summary>
                <ProfileShowcaseCard
                  data={p}
                  appBaseUrl={appBaseUrl}
                  evidenceOnly
                />
              </details>
            </section>
          </Reveal>
        )}
      </div>
    </DemoProvenanceContext.Provider>
  );
}
