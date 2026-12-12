"use client";

import React, { useState } from "react";
import { ProvenanceBadge, DemoProvenanceContext } from "./ProvenanceBadge";
import { ToolIcon } from "./ToolIcon";
import { ActivityHeatmapSection } from "./ActivityHeatmap";
import { ServicesSection } from "./ServicesSection";
import { summarizeVerification } from "@/lib/verification-summary";
import { AiCreationsSection } from "./AiCreationsSection";
import type { loadPublicProfileByUsername } from "@/lib/profile-loader";
import {
  MapPin,
  Share2,
  Copy,
  Check,
  Star,
  GitPullRequest,
  FolderGit2,
  ExternalLink,
  Trophy,
  Cpu,
  Layers,
  Youtube,
  Linkedin,
  AlertTriangle,
  Info,
} from "lucide-react";

type LoadedProfile = NonNullable<
  Awaited<ReturnType<typeof loadPublicProfileByUsername>>
>;

const STATUS_LABELS: Record<
  string,
  { label: string; color: string } | undefined
> = {
  HIRING: {
    label: "Hiring AI talent",
    color: "border-[#ead9b7] bg-[#fcf8ee] text-[#7d581c]",
  },
  OPEN_TO_GIGS: {
    label: "Open to AI consulting & collaboration",
    color: "border-[#c9ded0] bg-[#e5f0e9] text-[#2d5d41]",
  },
  JOB_SEEKING: {
    label: "Open to AI opportunities",
    color: "border-[#cfd9e1] bg-[#edf1f5] text-[#334e63]",
  },
};

export function ProfileShowcaseCard({
  data,
  appBaseUrl = "http://localhost:3000",
  isPreviewBanner = false,
  headingLevel = 1,
  evidenceOnly = false,
}: {
  data: LoadedProfile;
  appBaseUrl?: string;
  isPreviewBanner?: boolean;
  headingLevel?: 1 | 2;
  /** Reuse public evidence without changing the homepage/playground presentation. */
  evidenceOnly?: boolean;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const [copied, setCopied] = useState(false);
  const [showMethodNote, setShowMethodNote] = useState(false);
  const evidence = summarizeVerification(data);
  const readerDays30d = Object.values(data.creationEvidence).reduce(
    (n, e) => n + (e.usage?.readerDays30d || 0),
    0
  );
  const isDemo = data.user.id === "public-demo";

  const profileUrl = `${appBaseUrl.replace(/\/$/, "")}/u/${data.user.username}`;
  const verifiedToolsCount = data.toolsWall.lights.filter(
    (t) => t.tier !== "SELF_REPORTED"
  ).length;

  const shareText = isDemo
    ? "Explore Here: your personal home in the agent era. This link shows a synthetic example."
    : `Explore my Here page · MCP-connected: ${verifiedToolsCount} AI tools${
        data.github ? ` · GitHub ${data.github.totalStars} stars` : ""
      } · AI activity ${data.activity.scoreBreakdown.totalScore}/100`;

  const xShareHref = `https://x.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(profileUrl)}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(profileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusMeta = STATUS_LABELS[data.selfReported.currentStatus];

  return (
    <DemoProvenanceContext.Provider value={isDemo}>
      <div className="space-y-5">
        {!evidenceOnly && (
          <>
            {isDemo && (
              <div className="rounded-xl border border-[#ead9b7] bg-[#fcf8ee] px-4 py-3 text-xs leading-6 text-[#7d581c]">
                Example page · This person, metrics, activity, and verification states are synthetic and illustrate the product.
              </div>
            )}

            <section className="relative overflow-hidden rounded-2xl border border-[#e2e2e2] bg-white p-6">
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <img
                    src={
                      data.user.avatarUrl ||
                      `https://api.dicebear.com/9.x/glass/svg?seed=${data.user.username}`
                    }
                    alt={data.user.displayName}
                    className="h-20 w-20 rounded-2xl border border-[#dcdcdc] bg-[#f5f5f5] object-cover"
                  />
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Heading className="text-2xl font-semibold tracking-tight text-[#111]">
                        {data.user.displayName}
                      </Heading>
                      <span className="font-mono text-sm text-[#666]">
                        @{data.user.username}
                      </span>
                      {statusMeta && (
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                          <ProvenanceBadge
                            tier="SELF_REPORTED"
                            source="Self-reported work status"
                            compact
                          />
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#666]">
                      {isDemo ? "Synthetic example · " : ""}Verified{" "}
                      {evidence.verifiedCount} accounts · MCP connections:{" "}
                      {evidence.mcpConnections} items
                      {data.visibility.showUsageStats && !isDemo
                        ? ` · Anonymous creation reads in the last 30 days: ${readerDays30d} reader-days`
                        : ""}
                    </p>

                    {data.selfReported.city && (
                      <div className="flex items-center gap-2 text-xs text-[#666]">
                        <MapPin className="h-3.5 w-3.5 text-[#777]" />
                        <span>{data.selfReported.city}</span>
                        <ProvenanceBadge
                          tier="SELF_REPORTED"
                          source="Self-reported location"
                          compact
                        />
                      </div>
                    )}

                    {data.selfReported.bio && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <p className="max-w-2xl text-sm leading-relaxed text-[#222]">
                          {data.selfReported.bio}
                        </p>
                        <ProvenanceBadge
                          tier="SELF_REPORTED"
                          source="Self-reported biography"
                          updatedAt={data.selfReported.updatedAt}
                          compact
                        />
                      </div>
                    )}

                    {data.selfReported.specialties.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {data.selfReported.specialties.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[#e4e4e4] bg-[#f5f5f5] px-2.5 py-0.5 text-xs text-[#444]"
                          >
                            #{tag}
                          </span>
                        ))}
                        <ProvenanceBadge
                          tier="SELF_REPORTED"
                          source="Self-reported specialties"
                          compact
                        />
                      </div>
                    )}
                  </div>
                </div>

                {!isPreviewBanner && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={xShareHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2b2b2b]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share on X</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcdcdc] bg-white px-3 py-2 text-xs font-medium text-[#222] transition hover:bg-[#f5f5f5]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2d5d41]" />
                          <span className="text-[#2d5d41]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                    <a
                      href={`/u/${data.user.username}/opengraph-image`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#e2e2e2] bg-[#fafafa] px-2.5 py-2 text-xs text-[#666] transition hover:text-[#111]"
                      title="Preview the generated X / Open Graph share image"
                    >
                      <span>Share image</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            </section>

            <ActivityHeatmapSection
              visibleScore={data.activity.visibleScore}
              visibleHeatmap={data.activity.visibleHeatmap}
              scoreBreakdown={data.activity.scoreBreakdown}
              currentStreak={data.activity.currentStreak}
              activeDays30d={data.activity.activeDays30d}
              heatmap={data.activity.heatmap}
            />
          </>
        )}

        {/* AI Tool Light-up Wall */}
        {data.toolsWall.visible && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#111]">
                  AI toolkit
                </h2>
                <p className="mt-1 text-xs text-[#666]">
                  Three evidence levels: official authorization (reserved), MCP connection (client-reported), and self-reported use.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#666]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#2d5d41]" /> Official authorization
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#334e63]" /> MCP connections
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full border border-dashed border-[#888]" />{" "}
                  Self-reported
                </span>
              </div>
            </div>

            {data.toolsWall.lights.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#dcdcdc] p-6 text-center text-xs text-[#666]">
                No public AI tool connections yet
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.toolsWall.lights.map((item) => {
                  const isFull = item.tier === "FULL_VERIFIED";
                  const isSemi = item.tier === "SEMI_VERIFIED";

                  const cardStyle = isFull
                    ? "border-[#c9ded0] bg-[#f4f9f6]"
                    : isSemi
                    ? "border-[#cfd9e1] bg-[#f7f9fb]"
                    : "border-dashed border-[#dcdcdc] bg-[#fafafa]";

                  const iconWrapStyle = isFull
                    ? "bg-[#e5f0e9] text-[#2d5d41] border-[#c9ded0]"
                    : isSemi
                    ? "bg-[#edf1f5] text-[#334e63] border-[#cfd9e1]"
                    : "bg-white text-[#666] border-[#e2e2e2]";

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition ${cardStyle}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <a
                          href={item.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center gap-2.5"
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${iconWrapStyle}`}
                          >
                            <ToolIcon iconKey={item.iconKey} className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="flex items-center gap-1 text-sm font-semibold text-[#111] transition group-hover:underline">
                              <span>{item.name}</span>
                              <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-70" />
                            </div>
                            <div className="text-[11px] text-[#666]">
                              {isFull
                                ? "Official authorization"
                                : isSemi
                                ? "MCP handshake checked"
                                : "Self-reported use"}
                            </div>
                          </div>
                        </a>

                        <ProvenanceBadge
                          tier={
                            isFull
                              ? "VERIFIED"
                              : isSemi
                              ? "SEMI_VERIFIED"
                              : "SELF_REPORTED"
                          }
                          source={`AI toolkit · ${item.name}`}
                          method={
                            isSemi
                              ? `Remote MCP verify(code) handshake · Client-reported name: ${
                                  item.clientName || "unknown"
                                }${item.clientVersion ? ` v${item.clientVersion}` : ""}`
                              : undefined
                          }
                          updatedAt={item.lastVerifiedAt || item.firstLitAt}
                          extraNote={
                            isSemi && item.needsReview
                              ? "Historical record: client name mismatch. Pending review; this is not evidence of a matching connection."
                              : isSemi
                              ? "Client names are self-reported. They do not certify identity, a paid subscription, or usage duration."
                              : null
                          }
                          compact
                        />
                      </div>

                      {isSemi && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e9ee] pt-2 text-[11px] text-[#666]">
                          <span className="min-w-0 truncate font-mono text-[10px] text-[#334e63]">
                            client: {item.clientName || "mcp-client"}
                          </span>
                          {item.lastVerifiedAt && (
                            <span className="shrink-0">
                              {new Date(item.lastVerifiedAt).toLocaleDateString(
                                "en-US"
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {!evidenceOnly && (
          <AiCreationsSection
            evidence={data.creationEvidence}
            items={data.selfReported.creations}
            isDemo={isDemo}
            manifestUrl={
              data.visibility.allowAgentRead
                ? `/api/v1/u/${encodeURIComponent(data.user.username)}/agent.json`
                : undefined
            }
          />
        )}

        {/* Highlighted Published MCP Services */}
        {data.github && data.github.publishedMcp.length > 0 && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Cpu className="h-5 w-5 text-[#334e63]" />
                <h2 className="text-base font-semibold text-[#111]">
                  Published MCP servers ({data.github.publishedMcpCount})
                </h2>
                <ProvenanceBadge
                  tier="VERIFIED"
                  source={`GitHub (@${data.github.githubUsername})`}
                  method="Detected from repository topics (mcp / mcp-server) and MCP configuration files"
                  updatedAt={data.github.syncedAt}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {data.github.publishedMcp.map((repo) => (
                <a
                  key={repo.fullName}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border border-[#e4e4e4] bg-[#fafafa] p-4 transition hover:border-[#bbb] hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#111] group-hover:underline">
                      {repo.name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#7d581c]">
                      <Star className="h-3.5 w-3.5 fill-[#7d581c]/20" />
                      {repo.stars}
                    </span>
                  </div>
                  {repo.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-[#555]">
                      {repo.description}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {repo.topics.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-[#edf1f5] px-1.5 py-0.5 text-[10px] text-[#334e63]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* GitHub Open Source & AI Contributions */}
        {data.github && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <FolderGit2 className="h-5 w-5 text-[#2d5d41]" />
                <h2 className="text-base font-semibold text-[#111]">
                  GitHub &amp; open-source AI work
                </h2>
                <a
                  href={data.github.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[#666] hover:text-[#111] hover:underline"
                >
                  @{data.github.githubUsername} ↗
                </a>
                <ProvenanceBadge
                  tier="VERIFIED"
                  source={`GitHub Official API (@${data.github.githubUsername})`}
                  method={
                    data.github.isOAuthVerified
                      ? "GitHub OAuth with minimal read-only permissions and GraphQL metrics"
                      : "Metrics from GitHub's public API"
                  }
                  updatedAt={data.github.syncedAt}
                />
              </div>

              <span className="text-[11px] text-[#666]">
                Updated{" "}
                {new Date(data.github.syncedAt).toLocaleString("en-US", {
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>

            {data.github.syncStatus === "STALE" && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-[#ead9b7] bg-[#fcf8ee] px-3 py-2 text-xs text-[#7d581c]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  The last refresh encountered a rate limit or connection issue. Showing the last successful snapshot (
                  {new Date(data.github.syncedAt).toLocaleString("en-US")}).
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5">
                <div className="text-xs text-[#666]">Public repository stars</div>
                <div className="mt-1 flex items-baseline gap-1 text-xl font-semibold text-[#111]">
                  <span>{data.github.totalStars.toLocaleString()}</span>
                  <span className="text-xs font-normal text-[#7d581c]">★</span>
                </div>
              </div>

              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5">
                <div className="text-xs text-[#666]">AI projects / stars</div>
                <div className="mt-1 text-xl font-semibold text-[#2d5d41]">
                  {data.github.aiReposCount}{" "}
                  <span className="text-xs font-normal text-[#666]">
                    projects ({data.github.aiReposStars.toLocaleString()} ★)
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5">
                <div className="flex items-center justify-between text-xs text-[#666]">
                  <span>External repos contributed to</span>
                  <button
                    type="button"
                    onClick={() => setShowMethodNote((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-[#2d5d41] hover:underline"
                  >
                    <Info className="h-3 w-3" />
                    <span>Method</span>
                  </button>
                </div>
                <div className="mt-1 text-xl font-semibold text-[#111]">
                  {data.github.contributedReposCount}{" "}
                  <span className="text-xs font-normal text-[#666]">
                    external repos
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5">
                <div className="text-xs text-[#666]">
                  PRs merged into others&apos; repos
                </div>
                <div className="mt-1 flex items-baseline gap-1.5 text-xl font-semibold text-[#111]">
                  <GitPullRequest className="h-4 w-4 self-center text-[#334e63]" />
                  <span>{data.github.mergedExternalPrCount}</span>
                </div>
              </div>
            </div>

            {showMethodNote && (
              <div className="mt-3 rounded-xl border border-[#e4e4e4] bg-[#fafafa] p-3 text-xs text-[#444]">
                <strong className="text-[#111]">
                  How these metrics are calculated:
                </strong>{" "}
                {data.github.contributedReposMethod}
              </div>
            )}

            {data.github.topRepos.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#666]">
                  Top 5 public repositories by stars
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {data.github.topRepos.slice(0, 5).map((repo) => (
                    <a
                      key={repo.fullName}
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col justify-between rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5 transition hover:border-[#bbb] hover:bg-white"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 truncate">
                            <span className="truncate font-mono text-sm font-semibold text-[#111] group-hover:underline">
                              {repo.name}
                            </span>
                            {repo.isAiRelated && (
                              <span className="rounded bg-[#e5f0e9] px-1.5 py-0.5 text-[10px] font-medium text-[#2d5d41]">
                                AI
                              </span>
                            )}
                            {repo.isMcpServer && (
                              <span className="rounded bg-[#edf1f5] px-1.5 py-0.5 text-[10px] font-medium text-[#334e63]">
                                MCP
                              </span>
                            )}
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#7d581c]">
                            <Star className="h-3 w-3 fill-[#7d581c]/20" />
                            {repo.stars.toLocaleString()}
                          </span>
                        </div>
                        {repo.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#555]">
                            {repo.description}
                          </p>
                        )}
                      </div>
                      {repo.language && (
                        <div className="mt-2 text-[11px] text-[#777]">
                          {repo.language}
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {data.github.representativePrRepos.length > 0 && (
              <div className="mt-5 border-t border-[#ececec] pt-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#666]">
                  Selected open-source projects with merged PRs
                </h3>
                <div className="space-y-2">
                  {data.github.representativePrRepos.map((prRepo) => (
                    <div
                      key={prRepo.fullName}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e6e6e6] bg-[#fafafa] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <a
                          href={prRepo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono font-semibold text-[#111] hover:underline"
                        >
                          {prRepo.fullName}
                        </a>
                        <span className="mx-2 text-[#999]">·</span>
                        <a
                          href={prRepo.samplePrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#555] hover:text-[#111] hover:underline"
                        >
                          {prRepo.samplePrTitle}
                        </a>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#666]">
                        {prRepo.stars > 0 && (
                          <span>★ {prRepo.stars.toLocaleString()}</span>
                        )}
                        <span className="rounded bg-[#edf1f5] px-2 py-0.5 text-[#334e63]">
                          {prRepo.mergedPrCount} Merged PR
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Hugging Face Contributions */}
        {data.huggingFace && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="h-5 w-5 text-[#7d581c]" />
                <h2 className="text-base font-semibold text-[#111]">
                  Hugging Face models &amp; datasets
                </h2>
                <a
                  href={data.huggingFace.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[#666] hover:text-[#111] hover:underline"
                >
                  @{data.huggingFace.hfUsername} ↗
                </a>
                <ProvenanceBadge
                  tier="VERIFIED"
                  source={`Hugging Face Hub API (@${data.huggingFace.hfUsername})`}
                  method="Hugging Face OAuth connection and public Hub API metrics"
                  updatedAt={data.huggingFace.syncedAt}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3">
                <div className="text-xs text-[#666]">Models</div>
                <div className="mt-1 text-lg font-semibold text-[#111]">
                  {data.huggingFace.modelsCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3">
                <div className="text-xs text-[#666]">Datasets</div>
                <div className="mt-1 text-lg font-semibold text-[#111]">
                  {data.huggingFace.datasetsCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3">
                <div className="text-xs text-[#666]">Spaces</div>
                <div className="mt-1 text-lg font-semibold text-[#111]">
                  {data.huggingFace.spacesCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3">
                <div className="text-xs text-[#666]">Total downloads</div>
                <div className="mt-1 text-lg font-semibold text-[#2d5d41]">
                  {(
                    data.huggingFace.totalModelDownloads +
                    data.huggingFace.totalDatasetDownloads
                  ).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3">
                <div className="text-xs text-[#666]">Total likes</div>
                <div className="mt-1 text-lg font-semibold text-[#111]">
                  {(
                    data.huggingFace.totalModelLikes +
                    data.huggingFace.totalDatasetLikes +
                    data.huggingFace.totalSpaceLikes
                  ).toLocaleString()}
                </div>
              </div>
            </div>

            {data.huggingFace.topItems.length > 0 && (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {data.huggingFace.topItems.map((item) => (
                  <a
                    key={`${item.type}-${item.id}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3 transition hover:border-[#bbb] hover:bg-white"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-[#7d581c]">
                      {item.type}
                    </div>
                    <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[#111]">
                      {item.id}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-[#666]">
                      <span>♥ {item.likes.toLocaleString()}</span>
                      {item.downloads > 0 && (
                        <span>↓ {item.downloads.toLocaleString()}</span>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Self-Reported Products & Hackathon Awards */}
        {(data.selfReported.productLinks.length > 0 ||
          data.selfReported.hackathonAwards.length > 0) && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Trophy className="h-5 w-5 text-[#7d581c]" />
              <h2 className="text-base font-semibold text-[#111]">
                Independent projects &amp; hackathons
              </h2>
              <ProvenanceBadge
                tier="SELF_REPORTED"
                source="Self-reported"
                updatedAt={data.selfReported.updatedAt}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {data.selfReported.productLinks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#666]">
                    Projects built
                  </h3>
                  {data.selfReported.productLinks.map((prod, idx) => (
                    <a
                      key={idx}
                      href={prod.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5 transition hover:border-[#bbb] hover:bg-white"
                    >
                      <div className="flex items-center justify-between text-sm font-medium text-[#111]">
                        <span>{prod.name}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#777]" />
                      </div>
                      {prod.description && (
                        <p className="mt-1 text-xs text-[#555]">
                          {prod.description}
                        </p>
                      )}
                    </a>
                  ))}
                </div>
              )}

              {data.selfReported.hackathonAwards.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#666]">
                    Hackathon awards
                  </h3>
                  {data.selfReported.hackathonAwards.map((aw, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-3.5"
                    >
                      <div className="flex items-center justify-between text-sm font-medium text-[#7d581c]">
                        <span>{aw.award}</span>
                        {aw.year && (
                          <span className="text-xs text-[#777]">{aw.year}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[#333]">
                        {aw.event}
                        {aw.project ? ` · Project: ${aw.project}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {!evidenceOnly && (
          <ServicesSection items={data.services} isDemo={isDemo} />
        )}

        {/* Verified Social Accounts */}
        {data.socials.length > 0 && (
          <section className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
            <h2 className="mb-3.5 text-base font-semibold text-[#111]">
              Social accounts &amp; verification
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {data.socials.map((soc) => {
                const m = soc.metrics as Record<
                  string,
                  number | string | boolean
                >;
                return (
                  <div
                    key={soc.id}
                    className="flex flex-col justify-between rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={soc.profileUrl || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 font-semibold text-[#111] transition hover:underline"
                        >
                          {soc.provider === "X" && (
                            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#111] text-xs font-black text-white">
                              𝕏
                            </span>
                          )}
                          {soc.provider === "YOUTUBE" && (
                            <Youtube className="h-5 w-5 text-[#a92f39]" />
                          )}
                          {soc.provider === "LINKEDIN" && (
                            <Linkedin className="h-5 w-5 text-[#334e63]" />
                          )}
                          <span className="truncate text-sm">
                            {soc.provider === "LINKEDIN"
                              ? "LinkedIn connected"
                              : soc.username || soc.displayName}
                          </span>
                        </a>

                        <ProvenanceBadge
                          tier={
                            soc.verification.status === "VERIFIED" ||
                            soc.verification.status === "OWNERSHIP_VERIFIED"
                              ? "VERIFIED"
                              : "SELF_REPORTED"
                          }
                          source={
                            soc.provider === "X"
                              ? "Official X OAuth 2.0 API"
                              : soc.provider === "YOUTUBE"
                              ? "Google OAuth · YouTube Data API v3"
                              : "Sign In with LinkedIn (OpenID Connect)"
                          }
                          method={
                            soc.provider === "LINKEDIN"
                              ? "Account ownership checked through official OpenID Connect only; no page scraping"
                              : "Official OAuth connection · Metrics reflect the latest verification time"
                          }
                          updatedAt={
                            soc.verification.metricsVerifiedAt ||
                            soc.verification.verifiedAt
                          }
                          compact
                        />
                      </div>

                      <p className="mt-2 text-xs text-[#666]">
                        {soc.verification.status === "REAUTH_REQUIRED"
                          ? "Connected · Reauthorization needed"
                          : soc.verification.status === "STALE"
                          ? "Data may be out of date"
                          : soc.verification.status === "OWNERSHIP_VERIFIED"
                          ? "Account ownership only"
                          : soc.verification.status === "VERIFIED"
                          ? "OAuth & API verification"
                          : "Connected · Unverified"}
                      </p>

                      <div className="mt-3 text-xs text-[#555]">
                        {soc.provider === "X" && (
                          <div className="flex flex-wrap gap-3">
                            <span>
                              Followers{" "}
                              <strong className="text-[#111]">
                                {typeof m.followersCount === "number"
                                  ? m.followersCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                            <span>
                              Following{" "}
                              <strong className="text-[#111]">
                                {typeof m.followingCount === "number"
                                  ? m.followingCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                            <span>
                              Posts{" "}
                              <strong className="text-[#111]">
                                {typeof m.postsCount === "number"
                                  ? m.postsCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                          </div>
                        )}

                        {soc.provider === "YOUTUBE" && (
                          <div className="flex flex-wrap gap-3">
                            <span>
                              Subscribers{" "}
                              <strong className="text-[#111]">
                                {typeof m.subscriberCount === "number"
                                  ? m.subscriberCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                            <span>
                              Videos{" "}
                              <strong className="text-[#111]">
                                {typeof m.videoCount === "number"
                                  ? m.videoCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                            <span>
                              Views{" "}
                              <strong className="text-[#111]">
                                {typeof m.viewCount === "number"
                                  ? m.viewCount.toLocaleString()
                                  : "—"}
                              </strong>
                            </span>
                          </div>
                        )}

                        {soc.provider === "LINKEDIN" && (
                          <div className="flex items-center justify-between text-[#555]">
                            <span>
                              {soc.verification.status === "OWNERSHIP_VERIFIED"
                                ? "Account ownership verified"
                                : "Connected account"}{" "}
                              ({soc.displayName})
                            </span>
                            {soc.profileUrl && (
                              <a
                                href={soc.profileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#2d5d41] hover:underline"
                              >
                                Visit profile ↗
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {soc.lastSyncedAt && (
                      <div className="mt-3 border-t border-[#ececec] pt-2 text-[10px] text-[#777]">
                        Updated{" "}
                        {new Date(soc.lastSyncedAt).toLocaleString("en-US", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </DemoProvenanceContext.Provider>
  );
}
