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
    label: "🔥 正在招聘 AI 人才",
    color: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
  OPEN_TO_GIGS: {
    label: "⚡ 开放 AI 顾问 / 接活合作",
    color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
  JOB_SEEKING: {
    label: "🎯 正在寻找 AI 相关机会",
    color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/35",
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
  const readerDays30d = Object.values(data.creationEvidence).reduce((n,e)=>n+(e.usage?.readerDays30d||0),0);
  const isDemo = data.user.id === "public-demo";

  const profileUrl = `${appBaseUrl.replace(/\/$/, "")}/u/${data.user.username}`;
  const verifiedToolsCount = data.toolsWall.lights.filter(
    (t) => t.tier !== "SELF_REPORTED"
  ).length;

  const shareText = isDemo ? "来试试 AI Badge：把你的 AI 探索，变成一张名片。此链接展示合成示例数据。" : `来看看我的 AI Badge 个人展示墙 ⚡\n已通过 MCP 点亮 ${verifiedToolsCount} 款 AI 工具${
    data.github ? ` · GitHub ${data.github.totalStars} ⭐` : ""
  } · AI 活跃度 ${data.activity.scoreBreakdown.totalScore}/100`;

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
    <DemoProvenanceContext.Provider value={isDemo}><div className="space-y-5">
      {!evidenceOnly && <>
      {isDemo && <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-6 text-amber-200">
        示例名片 · 人物、贡献数字、活跃记录和验证状态均为合成数据，仅用于展示产品效果。
      </div>}
      {/* 1. Header Profile Card: Avatar, Nickname, Bio, Tags, Share */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/90 to-slate-950/90 p-6 shadow-xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <img
              src={
                data.user.avatarUrl ||
                `https://api.dicebear.com/9.x/glass/svg?seed=${data.user.username}`
              }
              alt={data.user.displayName}
              className="h-20 w-20 rounded-2xl border-2 border-slate-700/80 bg-slate-800 object-cover shadow-md"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <Heading className="text-2xl font-bold tracking-tight text-white">
                  {data.user.displayName}
                </Heading>
                <p className="mt-2 text-xs text-slate-400">{isDemo ? "合成数据 · " : ""}已验证 {evidence.verifiedCount} 项 · MCP 连接 {evidence.mcpConnections} 项{data.visibility.showUsageStats && !isDemo ? ` · 作品近 30 天匿名读取 ${readerDays30d} 次（按天去重）` : ""}</p>
                <span className="font-mono text-sm text-slate-400">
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
                      source="用户个人状态设置"
                      compact
                    />
                  </span>
                )}
              </div>

              {data.selfReported.city && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-slate-500" />
                  <span>{data.selfReported.city}</span>
                  <ProvenanceBadge
                    tier="SELF_REPORTED"
                    source="用户自述所在城市"
                    compact
                  />
                </div>
              )}

              {data.selfReported.bio && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-200">
                    {data.selfReported.bio}
                  </p>
                  <ProvenanceBadge
                    tier="SELF_REPORTED"
                    source="用户自述个人简介"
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
                      className="rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-0.5 text-xs text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                  <ProvenanceBadge
                    tier="SELF_REPORTED"
                    source="用户自述擅长方向"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-950 shadow hover:bg-slate-200 transition"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>分享到 X</span>
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 transition"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>复制链接</span>
                  </>
                )}
              </button>
              <a
                href={`/u/${data.user.username}/opengraph-image`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/60 px-2.5 py-2 text-xs text-slate-400 hover:text-white transition"
                title="预览动态生成的 X / Open Graph 分享大图"
              >
                <span>OG 图</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* 2. AI Activity Score & Combined Heatmap */}
      <ActivityHeatmapSection
        visibleScore={data.activity.visibleScore}
        visibleHeatmap={data.activity.visibleHeatmap}
        scoreBreakdown={data.activity.scoreBreakdown}
        currentStreak={data.activity.currentStreak}
        activeDays30d={data.activity.activeDays30d}
        heatmap={data.activity.heatmap}
      />
      </>}

      {/* 3. AI Tool Light-up Wall */}
      {data.toolsWall.visible && (
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                AI 工具点亮墙
              </h2>
              <p className="text-xs text-slate-400">
                分三档呈现：全亮（官方授权预留） · MCP 连接（客户端上报） · 灰色轮廓（自述）
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> 全亮
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-cyan-400" /> MCP 连接
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full border border-dashed border-slate-500" />{" "}
                自述轮廓
              </span>
            </div>
          </div>

          {data.toolsWall.lights.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              暂未点亮公开的 AI 工具
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.toolsWall.lights.map((item) => {
                const isFull = item.tier === "FULL_VERIFIED";
                const isSemi = item.tier === "SEMI_VERIFIED";

                const cardStyle = isFull
                  ? "border-emerald-400/60 bg-gradient-to-br from-emerald-500/20 via-slate-900 to-slate-900 shadow-lg shadow-emerald-950/40"
                  : isSemi
                  ? "border-cyan-400/50 bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-slate-950 shadow-md shadow-cyan-950/30"
                  : "border-dashed border-slate-700 bg-slate-950/40 opacity-80";

                const iconWrapStyle = isFull
                  ? "bg-emerald-400/20 text-emerald-300 border-emerald-400/40"
                  : isSemi
                  ? "bg-cyan-400/20 text-cyan-300 border-cyan-400/40"
                  : "bg-slate-900 text-slate-500 border-slate-700";

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${cardStyle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 group"
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border ${iconWrapStyle}`}
                        >
                          <ToolIcon iconKey={item.iconKey} className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1 text-sm font-semibold text-white group-hover:text-cyan-300 transition">
                            <span>{item.name}</span>
                            <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-70 transition" />
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {isFull
                              ? "官方授权验证"
                              : isSemi
                              ? "MCP 握手已核验"
                              : "自述使用过"}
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
                        source={`AI 工具点亮墙 · ${item.name}`}
                        method={
                          isSemi
                            ? `远程 MCP verify(code) 握手 · 客户端上报: ${
                                item.clientName || "unknown"
                              }${item.clientVersion ? ` v${item.clientVersion}` : ""}`
                            : undefined
                        }
                        updatedAt={item.lastVerifiedAt || item.firstLitAt}
                        extraNote={
                          isSemi && item.needsReview
                            ? "历史记录：客户端名称不匹配，待复核，不应视为匹配的连接证据。"
                            : isSemi ? "客户端名称自行上报，不代表官方身份、付费订阅或使用时长认证。" : null
                        }
                        compact
                      />
                    </div>

                    {isSemi && (
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
                        <span className="truncate font-mono text-[10px] text-cyan-300/90">
                          client: {item.clientName || "mcp-client"}
                        </span>
                        {item.lastVerifiedAt && (
                          <span>
                            {new Date(item.lastVerifiedAt).toLocaleDateString(
                              "zh-CN"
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

      {!evidenceOnly && <AiCreationsSection evidence={data.creationEvidence} items={data.selfReported.creations} isDemo={isDemo} manifestUrl={data.visibility.allowAgentRead ? `/api/v1/u/${encodeURIComponent(data.user.username)}/agent.json` : undefined} />}

      {/* 4A. Highlighted Published MCP Services */}
      {data.github && data.github.publishedMcp.length > 0 && (
        <section className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/25 via-slate-900/70 to-slate-900/70 p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-cyan-400" />
              <h2 className="text-base font-semibold text-white">
                发布的 MCP 服务（{data.github.publishedMcpCount}）
              </h2>
              <ProvenanceBadge
                tier="VERIFIED"
                source={`GitHub (@${data.github.githubUsername})`}
                method="仓库话题标签 (mcp / mcp-server) 及 MCP 配置文件特征自动识别"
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
                className="group rounded-xl border border-slate-800 bg-slate-950/70 p-4 hover:border-cyan-500/50 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-cyan-300 group-hover:underline">
                    {repo.name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300/30" />
                    {repo.stars}
                  </span>
                </div>
                {repo.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-300">
                    {repo.description}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {repo.topics.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-[10px] text-cyan-300"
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

      {/* 4B. GitHub Open Source & AI Contributions */}
      {data.github && (
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <FolderGit2 className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                GitHub 开源与 AI 贡献
              </h2>
              <a
                href={data.github.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-slate-400 hover:text-white"
              >
                @{data.github.githubUsername} ↗
              </a>
              <ProvenanceBadge
                tier="VERIFIED"
                source={`GitHub Official API (@${data.github.githubUsername})`}
                method={
                  data.github.isOAuthVerified
                    ? "GitHub OAuth 最小只读授权 + GraphQL 统计"
                    : "GitHub 官方公开接口直连核验"
                }
                updatedAt={data.github.syncedAt}
              />
            </div>

            <span className="text-[11px] text-slate-500">
              更新于{" "}
              {new Date(data.github.syncedAt).toLocaleString("zh-CN", {
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          {data.github.syncStatus === "STALE" && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                最近一次刷新遇到接口限流或网络波动，当前展示上次成功同步的数据（
                {new Date(data.github.syncedAt).toLocaleString("zh-CN")}）。
              </span>
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-xs text-slate-400">公开仓库总星数</div>
              <div className="mt-1 flex items-baseline gap-1 text-xl font-bold text-amber-300">
                <span>{data.github.totalStars.toLocaleString()}</span>
                <span className="text-xs font-normal text-slate-400">⭐</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-xs text-slate-400">AI 相关项目 / 星数</div>
              <div className="mt-1 text-xl font-bold text-emerald-300">
                {data.github.aiReposCount}{" "}
                <span className="text-xs font-normal text-slate-400">
                  个 ({data.github.aiReposStars.toLocaleString()} ⭐)
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>贡献开源项目数</span>
                <button
                  type="button"
                  onClick={() => setShowMethodNote((v) => !v)}
                  className="inline-flex items-center gap-0.5 text-cyan-400 hover:underline"
                >
                  <Info className="h-3 w-3" />
                  <span>口径</span>
                </button>
              </div>
              <div className="mt-1 text-xl font-bold text-white">
                {data.github.contributedReposCount}{" "}
                <span className="text-xs font-normal text-slate-400">个外部仓库</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="text-xs text-slate-400">合并至他人仓库 PR</div>
              <div className="mt-1 flex items-baseline gap-1 text-xl font-bold text-purple-300">
                <GitPullRequest className="h-4 w-4 self-center" />
                <span>{data.github.mergedExternalPrCount}</span>
              </div>
            </div>
          </div>

          {showMethodNote && (
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs text-slate-300">
              <strong className="text-cyan-300">📊 统计口径说明：</strong>{" "}
              {data.github.contributedReposMethod}
            </div>
          )}

          {/* Top 5 Starred Repositories */}
          {data.github.topRepos.length > 0 && (
            <div className="mt-5">
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                星数最高的前 5 个公开仓库
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {data.github.topRepos.slice(0, 5).map((repo) => (
                  <a
                    key={repo.fullName}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-950/50 p-3.5 hover:border-slate-600 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="truncate font-mono text-sm font-semibold text-white group-hover:text-emerald-300">
                            {repo.name}
                          </span>
                          {repo.isAiRelated && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                              AI
                            </span>
                          )}
                          {repo.isMcpServer && (
                            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                              MCP
                            </span>
                          )}
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300/30" />
                          {repo.stars.toLocaleString()}
                        </span>
                      </div>
                      {repo.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {repo.description}
                        </p>
                      )}
                    </div>
                    {repo.language && (
                      <div className="mt-2 text-[11px] text-slate-500">
                        {repo.language}
                      </div>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Representative Merged External PR Projects */}
          {data.github.representativePrRepos.length > 0 && (
            <div className="mt-5 border-t border-slate-800/80 pt-4">
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                合并 PR 的代表性开源项目
              </h3>
              <div className="space-y-2">
                {data.github.representativePrRepos.map((prRepo) => (
                  <div
                    key={prRepo.fullName}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3.5 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        href={prRepo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-purple-300 hover:underline"
                      >
                        {prRepo.fullName}
                      </a>
                      <span className="mx-2 text-slate-600">·</span>
                      <a
                        href={prRepo.samplePrUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-300 hover:text-white"
                      >
                        {prRepo.samplePrTitle}
                      </a>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      {prRepo.stars > 0 && (
                        <span>⭐ {prRepo.stars.toLocaleString()}</span>
                      )}
                      <span className="rounded bg-purple-500/15 px-2 py-0.5 text-purple-300">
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

      {/* 4C. Hugging Face Contributions */}
      {data.huggingFace && (
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-yellow-400" />
              <h2 className="text-base font-semibold text-white">
                Hugging Face 模型与数据贡献
              </h2>
              <a
                href={data.huggingFace.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-slate-400 hover:text-white"
              >
                @{data.huggingFace.hfUsername} ↗
              </a>
              <ProvenanceBadge
                tier="VERIFIED"
                source={`Hugging Face Hub API (@${data.huggingFace.hfUsername})`}
                method="Hugging Face OAuth 登录绑定 + 公开 Hub 接口统计"
                updatedAt={data.huggingFace.syncedAt}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Models</div>
              <div className="mt-1 text-lg font-bold text-white">
                {data.huggingFace.modelsCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Datasets</div>
              <div className="mt-1 text-lg font-bold text-white">
                {data.huggingFace.datasetsCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Spaces</div>
              <div className="mt-1 text-lg font-bold text-white">
                {data.huggingFace.spacesCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">总下载量</div>
              <div className="mt-1 text-lg font-bold text-emerald-300">
                {(
                  data.huggingFace.totalModelDownloads +
                  data.huggingFace.totalDatasetDownloads
                ).toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">总点赞数</div>
              <div className="mt-1 text-lg font-bold text-pink-300">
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
                  className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 hover:border-slate-600 transition"
                >
                  <div className="text-[10px] uppercase tracking-wider text-yellow-400/90">
                    {item.type}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-semibold text-white">
                    {item.id}
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                    <span>❤️ {item.likes.toLocaleString()}</span>
                    {item.downloads > 0 && (
                      <span>⬇️ {item.downloads.toLocaleString()}</span>
                    )}
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4D. Self-Reported Products & Hackathon Awards */}
      {(data.selfReported.productLinks.length > 0 ||
        data.selfReported.hackathonAwards.length > 0) && (
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-semibold text-white">
              独立产品与黑客松奖项
            </h2>
            <ProvenanceBadge
              tier="SELF_REPORTED"
              source="用户自述提交"
              updatedAt={data.selfReported.updatedAt}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {data.selfReported.productLinks.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">
                  做过的产品
                </h3>
                {data.selfReported.productLinks.map((prod, idx) => (
                  <a
                    key={idx}
                    href={prod.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-xl border border-slate-800 bg-slate-950/60 p-3 hover:border-slate-600 transition"
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-white">
                      <span>{prod.name}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    {prod.description && (
                      <p className="mt-1 text-xs text-slate-400">
                        {prod.description}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            )}

            {data.selfReported.hackathonAwards.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400">
                  黑客松获奖经历
                </h3>
                {data.selfReported.hackathonAwards.map((aw, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                  >
                    <div className="flex items-center justify-between text-sm font-medium text-amber-300">
                      <span>{aw.award}</span>
                      {aw.year && (
                        <span className="text-xs text-slate-500">{aw.year}</span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-200">
                      {aw.event}
                      {aw.project ? ` · 作品：${aw.project}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {!evidenceOnly && <ServicesSection items={data.services} isDemo={isDemo} />}

      {/* 5. Verified Social Accounts */}
      {data.socials.length > 0 && (
        <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 sm:p-6">
          <h2 className="mb-3.5 text-base font-semibold text-white">
            社交账号与核验状态
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {data.socials.map((soc) => {
              const m = soc.metrics as Record<string, number | string | boolean>;
              return (
                <div
                  key={soc.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={soc.profileUrl || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 font-semibold text-white hover:text-emerald-300 transition"
                      >
                        {soc.provider === "X" && (
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-white text-xs font-black text-black">
                            𝕏
                          </span>
                        )}
                        {soc.provider === "YOUTUBE" && (
                          <Youtube className="h-5 w-5 text-red-500" />
                        )}
                        {soc.provider === "LINKEDIN" && (
                          <Linkedin className="h-5 w-5 text-sky-400" />
                        )}
                        <span className="truncate text-sm">
                          {soc.provider === "LINKEDIN"
                            ? "已绑定 LinkedIn"
                            : soc.username || soc.displayName}
                        </span>
                      </a>

                      <ProvenanceBadge
                        tier={soc.verification.status === "VERIFIED" || soc.verification.status === "OWNERSHIP_VERIFIED" ? "VERIFIED" : "SELF_REPORTED"}
                        source={
                          soc.provider === "X"
                            ? "X OAuth 2.0 官方接口"
                            : soc.provider === "YOUTUBE"
                            ? "Google OAuth · YouTube Data API v3"
                            : "Sign In with LinkedIn (OpenID Connect)"
                        }
                        method={
                          soc.provider === "LINKEDIN"
                            ? "仅用官方 OpenID Connect 证明账号归属，严格遵守协议不抓取页面"
                            : "官方 OAuth 账号绑定 · 指标按最近核验时间展示"
                        }
                        updatedAt={soc.verification.metricsVerifiedAt || soc.verification.verifiedAt}
                        compact
                      />
                    </div>

                    <p className="mt-2 text-xs text-amber-200">{soc.verification.status === "REAUTH_REQUIRED" ? "已绑定，需重新授权" : soc.verification.status === "STALE" ? "数据可能过期" : soc.verification.status === "OWNERSHIP_VERIFIED" ? "仅核验账号归属" : soc.verification.status === "VERIFIED" ? "OAuth 与 API 核验" : "已绑定，未核验"}</p>
                    <div className="mt-3 text-xs text-slate-300">
                      {soc.provider === "X" && (
                        <div className="flex flex-wrap gap-3">
                          <span>
                            粉丝{" "}
                            <strong className="text-white">
                              {typeof m.followersCount === "number" ? m.followersCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                          <span>
                            关注{" "}
                            <strong className="text-white">
                              {typeof m.followingCount === "number" ? m.followingCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                          <span>
                            发帖{" "}
                            <strong className="text-white">
                              {typeof m.postsCount === "number" ? m.postsCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                        </div>
                      )}

                      {soc.provider === "YOUTUBE" && (
                        <div className="flex flex-wrap gap-3">
                          <span>
                            订阅{" "}
                            <strong className="text-white">
                              {typeof m.subscriberCount === "number" ? m.subscriberCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                          <span>
                            视频{" "}
                            <strong className="text-white">
                              {typeof m.videoCount === "number" ? m.videoCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                          <span>
                            播放{" "}
                            <strong className="text-white">
                              {typeof m.viewCount === "number" ? m.viewCount.toLocaleString() : "—"}
                            </strong>
                          </span>
                        </div>
                      )}

                      {soc.provider === "LINKEDIN" && (
                        <div className="flex items-center justify-between text-slate-400">
                          <span>{soc.verification.status === "OWNERSHIP_VERIFIED" ? "账号归属已核验" : "已绑定账号"}（{soc.displayName}）</span>
                          {soc.profileUrl && (
                            <a
                              href={soc.profileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sky-400 hover:underline"
                            >
                              访问主页 ↗
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {soc.lastSyncedAt && (
                    <div className="mt-3 border-t border-slate-800/70 pt-2 text-[10px] text-slate-500">
                      更新于{" "}
                      {new Date(soc.lastSyncedAt).toLocaleString("zh-CN", {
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
    </div></DemoProvenanceContext.Provider>
  );
}
