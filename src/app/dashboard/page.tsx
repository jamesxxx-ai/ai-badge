"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ToolIcon } from "@/components/ToolIcon";
import { CopyShareLink } from "@/components/CopyShareLink";
import { ServicesEditor } from "@/components/ServicesEditor";
import { AiCreationsEditor } from "@/components/AiCreationsEditor";
import type { computeDiscoverability } from "@/lib/discoverability";
import type { AiCreation } from "@/lib/ai-creations";
import {
  Sparkles,
  Check,
  Copy,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  Plus,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from "lucide-react";

import { VerificationDialog, createVerification, type VerificationData } from "@/components/VerificationDialog";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  // Verification modal state
  const [verifyModal, setVerifyModal] = useState<VerificationData | null>(
    null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Editable form states
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [specialtiesText, setSpecialtiesText] = useState("");
  const [currentStatus, setCurrentStatus] = useState("HIDDEN");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [products, setProducts] = useState<
    Array<{ name: string; url: string; description?: string }>
  >([]);
  const [awards, setAwards] = useState<
    Array<{ event: string; award: string; project?: string; year?: string }>
  >([]);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});

  // Quick sync handles
  const [ghHandleInput, setGhHandleInput] = useState("");
  const [hfHandleInput, setHfHandleInput] = useState("");
  const [syncingPlatform, setSyncingPlatform] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMe = useCallback(async (hydrateForm = true) => {
    const res = await fetch("/api/me");
    if (res.status === 401) {
      router.push("/#login");
      return;
    }
    if (!res.ok) throw new Error("暂时无法加载资料，请刷新重试。");
    const json = await res.json();
    setData(json);

    const prof = json.profile;
    if (prof && hydrateForm) {
      setDisplayName(prof.user.displayName || "");
      setAvatarUrl(prof.user.avatarUrl || "");
      setBio(prof.selfReported.bio || "");
      setCity(prof.selfReported.city || "");
      setSpecialtiesText((prof.selfReported.specialties || []).join(", "));
      setCurrentStatus(prof.selfReported.currentStatus || "HIDDEN");
      setLinkedinUrl(prof.selfReported.linkedinProfileUrl || "");
      setProducts(prof.selfReported.productLinks || []);
      setAwards(prof.selfReported.hackathonAwards || []);
      setVisibility(Object.fromEntries(Object.entries(prof.visibility || {}).filter(([, value]) => typeof value === "boolean")) as Record<string, boolean>);
      if (prof.github?.githubUsername) {
        setGhHandleInput(prof.github.githubUsername);
      }
      if (prof.huggingFace?.hfUsername) {
        setHfHandleInput(prof.huggingFace.hfUsername);
      }
    }
    setLoading(false);
  }, [router]);

  const [loadError, setLoadError] = useState("");
  useEffect(() => { fetchMe().catch(() => setLoadError("资料加载失败，请刷新页面重试。")); }, [fetchMe]);

  const copyText = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); } catch { showToast("复制失败，请手动选择内容复制。"); return; }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const [generatingVerification, setGeneratingVerification] = useState(false);
  const handleOpenVerify = async (toolId: string) => {
    if (generatingVerification) return;
    setGeneratingVerification(true);
    try { setVerifyModal(await createVerification(toolId)); }
    catch (err) { showToast(err instanceof Error ? err.message : "网络连接失败，请重试"); }
    finally { setGeneratingVerification(false); }
  };

  const handleToolAction = async (
    action: "self_light" | "unlight" | "toggle_public",
    toolId: string,
    isPublic?: boolean
  ) => {
    try {
      const res = await fetch("/api/me/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, toolId, isPublic }) });
      if (!res.ok) throw new Error((await res.json()).error || "更新失败");
      await fetchMe(false); showToast("工具状态已更新");
    } catch (err) { showToast(err instanceof Error ? err.message : "网络错误，请重试"); }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const specialties = specialtiesText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          avatarUrl,
          selfProfile: {
            bio,
            city,
            specialties,
            currentStatus,
            linkedinProfileUrl: linkedinUrl,
            productLinks: products.filter((p) => p.name && p.url),
            hackathonAwards: awards.filter((a) => a.event && a.award),
          },
          visibility,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "保存失败，请重试");
      showToast("✅ 个人资料与公开设置已保存");
      await fetchMe();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "网络错误，内容尚未保存");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVis = async (key: string) => {
    const nextValue = !visibility[key];
    try {
      const res = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visibility: { [key]: nextValue } }) });
      if (!res.ok) throw new Error((await res.json()).error || "公开设置保存失败");
      setVisibility(previous => ({ ...previous, [key]: nextValue }));
    } catch (err) { showToast(err instanceof Error ? err.message : "网络错误，设置未保存"); }
  };

  const handleAccountPublicToggle = async (provider: string, isPublic: boolean) => {
    try {
      const res = await fetch("/api/me/accounts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, isPublic }) });
      if (!res.ok) throw new Error((await res.json()).error || "公开设置保存失败");
      await fetchMe(false);
    } catch (err) { showToast(err instanceof Error ? err.message : "网络错误，请重试"); }
  };

  const handleUnbindAccount = async (provider: string) => {
    if (!confirm(`确定解绑 ${provider} 并销毁保存的访问令牌吗？`)) return;
    try {
      const res = await fetch(`/api/me/accounts?provider=${provider}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || "解绑失败");
      await fetchMe(false); showToast(`已解绑 ${provider}`);
    } catch (err) { showToast(err instanceof Error ? err.message : "网络错误，请重试"); }
  };

  const handleSyncPublic = async (
    action: "sync_github_public" | "sync_hf_public" | "refresh_all",
    username?: string
  ) => {
    setSyncingPlatform(action);
    try {
      const res = await fetch("/api/me/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, username }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(`⚠️ ${json.error || "同步失败"}`);
      } else {
        showToast("✅ 官方接口数据同步完成！");
        await fetchMe();
      }
    } finally {
      setSyncingPlatform(null);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = prompt(
      "危险操作：此操作将永久删除你的账号、所有加密令牌、点亮记录与统计快照。请输入 DELETE 确认删除："
    );
    if (confirmed !== "DELETE") return;
    try {
      const res = await fetch("/api/me", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: confirmed }) });
      if (!res.ok) throw new Error((await res.json()).error || "删除失败，请重试");
      router.push("/"); router.refresh();
    } catch (err) { showToast(err instanceof Error ? err.message : "网络错误，请重试"); }
  };

  if (loadError) return <div role="alert" className="p-10 text-center text-red-300">{loadError}</div>;
  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        加载编辑台中...
      </div>
    );
  }

  const profile = data.profile as {
    user: { username: string; displayName: string };
    selfReported: { creations: AiCreation[] };
    toolsWall: {
      catalog: Array<{
        id: string;
        slug: string;
        name: string;
        vendor: string;
        iconKey: string;
        description: string;
        supportsMcp: boolean;
      }>;
      lights: Array<{
        toolId: string;
        tier: string;
        isPublic: boolean;
        clientName: string | null;
        lastVerifiedAt: string | null;
        needsReview: boolean;
      }>;
    };
  };

  const connectedAccounts = (data.connectedAccounts || []) as Array<{
    provider: string;
    username: string | null;
    displayName: string | null;
    isPublic: boolean;
    lastSyncedAt: string | null;
    lastSyncStatus: string;
  }>;

  const lightMap = new Map(
    profile.toolsWall.lights.map((l) => [l.toolId, l])
  );
  const discoverability = data?.discoverability as ReturnType<typeof computeDiscoverability> | undefined;
  const accountMap = new Map(
    connectedAccounts.map((a) => [a.provider, a])
  );

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        currentUser={profile.user}
        isAdmin={Boolean(data.isAdmin)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/40 bg-slate-900/95 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div>
            <h1 className="text-xl font-bold text-white">
              管理我的 AI Badge 展示墙
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              公开主页地址：
              <Link
                href={`/u/${profile.user.username}`}
                className="ml-1 font-mono text-emerald-400 hover:underline"
              >
                /u/{profile.user.username} ↗
              </Link>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSyncPublic("refresh_all")}
              disabled={syncingPlatform === "refresh_all"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncingPlatform === "refresh_all" ? "animate-spin" : ""
                }`}
              />
              <span>刷新所有绑定平台</span>
            </button>
            <Link
              href={`/u/${profile.user.username}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
            >
              <span>预览公开卡片</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Module A: AI Tools Light-up Wall */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                模块 A：AI 工具点亮墙（远程 MCP 验证）
              </h2>
              <p className="text-xs text-slate-400">
                点击「去验证」生成 10 分钟有效的一次性验证码，在你的 AI 工具里调用{" "}
                <code className="text-cyan-300">ai-badge.verify</code> 即可获得 MCP 连接徽章
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleVis("showToolsWall")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300"
            >
              {visibility.showToolsWall !== false ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  <span>模块已公开</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                  <span>模块已隐藏</span>
                </>
              )}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {profile.toolsWall.catalog.map((tool) => {
              const lit = lightMap.get(tool.id);
              const isVerified =
                lit?.tier === "SEMI_VERIFIED" || lit?.tier === "FULL_VERIFIED";
              const isSelf = lit?.tier === "SELF_REPORTED";

              return (
                <div
                  key={tool.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isVerified
                      ? "border-cyan-500/40 bg-cyan-950/15"
                      : isSelf
                      ? "border-dashed border-slate-700 bg-slate-950/60"
                      : "border-slate-800 bg-slate-950/40"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-cyan-300">
                          <ToolIcon iconKey={tool.iconKey} className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {tool.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {isVerified
                              ? `⚡ MCP 连接已验证 (${lit?.clientName || "client"})`
                              : isSelf
                              ? "📝 已标记用过（自述）"
                              : "尚未点亮"}
                          </div>
                        </div>
                      </div>

                      {lit && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToolAction(
                              "toggle_public",
                              tool.id,
                              !lit.isPublic
                            )
                          }
                          title={lit.isPublic ? "点击隐藏" : "点击公开"}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                          {lit.isPublic ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {tool.description}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {tool.supportsMcp && (
                      <button
                        type="button"
                        disabled={generatingVerification}
                          onClick={() => handleOpenVerify(tool.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isVerified ? "重新验证更新时间" : "去验证 (MCP)"}</span>
                      </button>
                    )}

                    {!lit && (
                      <button
                        type="button"
                        onClick={() => handleToolAction("self_light", tool.id)}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white transition"
                      >
                        仅标记用过（自述）
                      </button>
                    )}

                    {lit && (
                      <button
                        type="button"
                        onClick={() => handleToolAction("unlight", tool.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs text-slate-500 hover:text-red-400 transition"
                      >
                        取消点亮
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <AiCreationsEditor
          key={profile.user.username}
          initialItems={profile.selfReported.creations || []}
          username={profile.user.username}
          sectionVisible={visibility.showCreations !== false}
        />

        <ServicesEditor onSaved={() => fetchMe(false)} />
        <section className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-5">
          <h2 className="text-lg font-semibold">允许别人的 Agent 按需求搜到我</h2>
          {discoverability && <div className="my-4 rounded-xl border border-slate-700 p-4"><p>Agent 可发现度：{discoverability.score}/100（仅按已保存的公开字段计算）</p><p className="mt-2 text-xs text-slate-400">{discoverability.note}</p><ul className="mt-3 space-y-1 text-sm text-slate-300">{discoverability.nextSteps.slice(0,4).map(s=><li key={s.action}>{s.action} +{s.points}</li>)}</ul></div>}
          <p className="my-3 text-sm leading-6 text-slate-300">默认关闭。开启后，搜索可显示昵称、公开简介与技能、服务数量、核验摘要和公开接单状态。需先允许 Agent 读取并公开简介或技能。关闭可停止后续搜索展示，已下载内容无法撤回。公开主页仍可由持有链接的人访问；noindex 只是给搜索引擎的提示。</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={visibility.discoverable === true} onChange={()=>handleToggleVis("discoverable")} /> 允许按需求发现我</label>
          {visibility.discoverable && visibility.allowAgentRead && visibility.showDiscoverScore !== false && <CopyShareLink url={`/u/${profile.user.username}/score`} />}
          {visibility.discoverable && visibility.allowAgentRead && visibility.showDiscoverScore !== false && <Link href={`/u/${profile.user.username}/score`} className="mt-4 inline-block text-cyan-300 underline">查看并分享 Agent 可发现度分数卡 →</Link>}
        </section>

        {/* Modules B, C, D: Connected Platforms */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              模块 B / C / D：平台授权绑定与数据同步
            </h2>
            <p className="text-xs text-slate-400">
              全部采用官方 OAuth / 公开接口最小权限读取，令牌 AES-256-GCM 加密存储，定时刷新；以最近成功核验时间为准
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                key: "X",
                slug: "x",
                title: "X (Twitter) 主账号",
                desc: "OAuth 2.0 授权读取用户名、粉丝数、关注数、发帖数",
              },
              {
                key: "GITHUB",
                slug: "github",
                title: "GitHub 开源与 AI 贡献",
                desc: "最小公开只读权限，统计总星数、Top 5 仓库、外部合并 PR、AI 与 MCP 服务及年度热力图",
              },
              {
                key: "HUGGINGFACE",
                slug: "huggingface",
                title: "Hugging Face 模型社区",
                desc: "官方 OAuth 登录连接，统计公开 Models / Datasets / Spaces 数量、点赞与下载量",
              },
              {
                key: "YOUTUBE",
                slug: "youtube",
                title: "YouTube 频道",
                desc: "Google OAuth (youtube.readonly) 读取本人频道订阅数、视频数与总播放量",
              },
              {
                key: "LINKEDIN",
                slug: "linkedin",
                title: "LinkedIn 身份归属核验",
                desc: "官方 Sign In with LinkedIn (OIDC)，仅证明账号归属并展示主页链接，绝不抓取页面",
              },
            ].map((item) => {
              const bound = accountMap.get(item.key);
              return (
                <div
                  key={item.key}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {item.title}
                      </span>
                      {bound ? (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                          已连接 @{bound.username || bound.displayName}
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                          未绑定
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                    {bound?.lastSyncStatus === "REAUTH_REQUIRED" && <p className="mt-2 text-xs text-amber-300">授权已失效，请重新授权。公开核验状态已降级。</p>}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`/api/auth/oauth/${item.slug}/start`}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 transition"
                    >
                      {bound ? "重新 OAuth 授权" : "OAuth 连接"}
                    </a>
                    {bound && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleAccountPublicToggle(item.key, !bound.isPublic)
                          }
                          className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300"
                        >
                          {bound.isPublic ? "公开" : "隐藏"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnbindAccount(item.key)}
                          className="rounded-lg px-2 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          解绑
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Local Dev Direct Official Public API Sync Box */}
          {Boolean(data.enableDevAuth) && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-3">
              <div className="text-xs font-semibold text-emerald-300">
                ⚡ 本地实测通道：免 OAuth 应用审批直接按用户名拉取 GitHub / Hugging Face 官方公开数据
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ghHandleInput}
                    onChange={(e) => setGhHandleInput(e.target.value)}
                    placeholder="真实 GitHub 用户名 (如 modelcontextprotocol 或 karpathy)"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={syncingPlatform === "sync_github_public"}
                    onClick={() =>
                      handleSyncPublic("sync_github_public", ghHandleInput)
                    }
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {syncingPlatform === "sync_github_public"
                      ? "同步中..."
                      : "同步 GitHub"}
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hfHandleInput}
                    onChange={(e) => setHfHandleInput(e.target.value)}
                    placeholder="真实 Hugging Face 用户名 (如 Qwen 或 merve)"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={syncingPlatform === "sync_hf_public"}
                    onClick={() =>
                      handleSyncPublic("sync_hf_public", hfHandleInput)
                    }
                    className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    {syncingPlatform === "sync_hf_public"
                      ? "同步中..."
                      : "同步 HF"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Module F: Self-Reported Info & Visibility Settings */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                个人资料与公开设置
              </h2>
              <p className="text-xs text-slate-400">
                本区域填写的所有内容在公开主页均明确标注为「自述」
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
            >
              {saving ? "保存中..." : "保存个人资料"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                展示昵称
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                目前状态（自述）
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="HIDDEN">不显示状态</option>
                <option value="HIRING">🔥 在招（正在招聘 AI 人才）</option>
                <option value="OPEN_TO_GIGS">⚡ 接活（开放顾问 / 独立开发）</option>
                <option value="JOB_SEEKING">🎯 求职（寻找 AI 相关岗位）</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                所在城市（自述）
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="例如：北京 / 杭州 / Remote"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                LinkedIn 个人主页链接（配合 LinkedIn 绑定展示）
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/yourname"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              个人简介（自述）
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">
              擅长方向标签（用逗号分隔，自述）
            </label>
            <input
              type="text"
              value={specialtiesText}
              onChange={(e) => setSpecialtiesText(e.target.value)}
              placeholder="MCP Servers, AI Agents, RAG, Next.js"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
            />
          </div>

          {/* Product Links */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                做过的产品链接（自述）
              </span>
              <button
                type="button"
                onClick={() =>
                  setProducts([
                    ...products,
                    { name: "", url: "", description: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> 添加产品
              </button>
            </div>
            {products.map((p, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-3">
                <input
                  placeholder="产品名称"
                  value={p.name}
                  onChange={(e) => {
                    const next = [...products];
                    next[idx] = { ...p, name: e.target.value };
                    setProducts(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <input
                  placeholder="https://..."
                  value={p.url}
                  onChange={(e) => {
                    const next = [...products];
                    next[idx] = { ...p, url: e.target.value };
                    setProducts(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="一句话描述"
                    value={p.description || ""}
                    onChange={(e) => {
                      const next = [...products];
                      next[idx] = { ...p, description: e.target.value };
                      setProducts(next);
                    }}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProducts(products.filter((_, i) => i !== idx))
                    }
                    className="text-slate-500 hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Hackathon Awards */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                黑客松获奖记录（自述）
              </span>
              <button
                type="button"
                onClick={() =>
                  setAwards([
                    ...awards,
                    { event: "", award: "", project: "", year: "2026" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> 添加奖项
              </button>
            </div>
            {awards.map((aw, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-4">
                <input
                  placeholder="赛事名称"
                  value={aw.event}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, event: e.target.value };
                    setAwards(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <input
                  placeholder="所获奖项 (如 一等奖)"
                  value={aw.award}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, award: e.target.value };
                    setAwards(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <input
                  placeholder="参赛项目名称"
                  value={aw.project || ""}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, project: e.target.value };
                    setAwards(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="年份"
                    value={aw.year || ""}
                    onChange={(e) => {
                      const next = [...awards];
                      next[idx] = { ...aw, year: e.target.value };
                      setAwards(next);
                    }}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setAwards(awards.filter((_, i) => i !== idx))}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Granular Visibility Toggles */}
          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-3 text-xs font-semibold text-slate-300">
              细粒度公开开关（关闭后他人访问 /u/{profile.user.username} 不会展示对应项）
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {[
                ["showActivityScore", "显示 AI 活跃度分数"],
                ["showHeatmap", "显示贡献热力图"],
                ["showToolsWall", "显示 AI 工具点亮墙"],
                ["showSelfReportedTools", "显示仅自述的工具"],
                ["showGithub", "显示 GitHub 贡献"],
                ["showMcpServices", "单独展示发布的 MCP 服务"],
                ["showHuggingFace", "显示 Hugging Face"],
                ["showSocials", "显示已绑定社交账号"],
                ["showBio", "显示个人简介"],
                ["showCity", "显示所在城市"],
                ["showSpecialties", "显示擅长方向标签"],
                ["showCurrentStatus", "显示合作与求职状态"],
                ["showProducts", "显示独立产品链接"],
                ["showCreations", "显示我构建的 Agent 工具"],
                ["showServices", "展示服务与报价"],
                ["showUsageStats", "展示匿名读取统计（日去重）"],
                ["showDiscoverScore", "公开 Agent 可发现度分数卡"],
                ["allowAgentRead", "开放公开名片与工具的 Agent 读取接口"],
                ["showAwards", "显示黑客松奖项"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={visibility[key] !== false}
                    onChange={() => handleToggleVis(key)}
                    className="accent-emerald-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </form>

        {/* Danger Zone: Revoke & Delete All Data */}
        <section className="rounded-2xl border border-red-500/25 bg-red-950/10 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-red-300">
                账号注销与数据彻底清除
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                永久删除当前账号、所有加密第三方 OAuth 令牌、工具点亮记录、验证码历史及统计快照，不可恢复。
              </p>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/25 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>删除账号和全部数据</span>
            </button>
          </div>
        </section>
      </main>

      {verifyModal && <VerificationDialog key={verifyModal.id} initial={verifyModal} username={String((data?.profile as { user?: { username?: string } })?.user?.username || "")} onClose={() => setVerifyModal(null)} onVerified={() => void fetchMe(false)} />}

    </div>
  );
}
