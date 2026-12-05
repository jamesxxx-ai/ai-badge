"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ToolIcon } from "@/components/ToolIcon";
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

interface VerificationModalData {
  code: string;
  expiresAt: string;
  tool: { id: string; slug: string; name: string };
  mcpUrl: string;
  promptInstruction: string;
  setupGuide: {
    configPath?: string;
    cliCommand?: string;
    configSnippet?: string;
    steps?: string[];
    notes?: string;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  // Verification modal state
  const [verifyModal, setVerifyModal] = useState<VerificationModalData | null>(
    null
  );
  const [verifyStatus, setVerifyStatus] = useState<{
    verified: boolean;
    clientName?: string | null;
    clientVersion?: string | null;
    needsReview?: boolean;
  } | null>(null);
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

  const fetchMe = useCallback(async () => {
    const res = await fetch("/api/me");
    if (res.status === 401) {
      router.push("/#login");
      return;
    }
    const json = await res.json();
    setData(json);

    const prof = json.profile;
    if (prof) {
      setDisplayName(prof.user.displayName || "");
      setAvatarUrl(prof.user.avatarUrl || "");
      setBio(prof.selfReported.bio || "");
      setCity(prof.selfReported.city || "");
      setSpecialtiesText((prof.selfReported.specialties || []).join(", "));
      setCurrentStatus(prof.selfReported.currentStatus || "HIDDEN");
      setLinkedinUrl(prof.selfReported.linkedinProfileUrl || "");
      setProducts(prof.selfReported.productLinks || []);
      setAwards(prof.selfReported.hackathonAwards || []);
      setVisibility(prof.visibility || {});
      if (prof.github?.githubUsername) {
        setGhHandleInput(prof.github.githubUsername);
      }
      if (prof.huggingFace?.hfUsername) {
        setHfHandleInput(prof.huggingFace.hfUsername);
      }
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  // Poll verification status while modal is open
  useEffect(() => {
    if (!verifyModal || verifyStatus?.verified) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/me/tools/verify-code?code=${encodeURIComponent(
            verifyModal.code
          )}`
        );
        if (!res.ok) return;
        const st = await res.json();
        if (st.verified) {
          setVerifyStatus({
            verified: true,
            clientName: st.clientName,
            clientVersion: st.clientVersion,
            needsReview: st.needsReview,
          });
          fetchMe();
        }
      } catch {
        // ignore transient poll errors
      }
    }, 2200);

    return () => clearInterval(timer);
  }, [verifyModal, verifyStatus, fetchMe]);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleOpenVerify = async (toolId: string) => {
    setVerifyStatus(null);
    const res = await fetch("/api/me/tools/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toolId }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "生成验证码失败");
      return;
    }
    setVerifyModal(json);
  };

  const handleToolAction = async (
    action: "self_light" | "unlight" | "toggle_public",
    toolId: string,
    isPublic?: boolean
  ) => {
    await fetch("/api/me/tools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, toolId, isPublic }),
    });
    await fetchMe();
    showToast("工具状态已更新");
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
      if (res.ok) {
        showToast("✅ 个人资料与公开设置已保存");
        await fetchMe();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVis = async (key: string) => {
    const next = { ...visibility, [key]: !visibility[key] };
    setVisibility(next);
    await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility: { [key]: next[key] } }),
    });
  };

  const handleAccountPublicToggle = async (
    provider: string,
    isPublic: boolean
  ) => {
    await fetch("/api/me/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, isPublic }),
    });
    await fetchMe();
  };

  const handleUnbindAccount = async (provider: string) => {
    if (!confirm(`确定解绑 ${provider} 并销毁保存的访问令牌吗？`)) return;
    await fetch(`/api/me/accounts?provider=${provider}`, { method: "DELETE" });
    await fetchMe();
    showToast(`已解绑 ${provider}`);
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
    await fetch("/api/me", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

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
                <code className="text-cyan-300">ai-badge.verify</code> 即可半亮点亮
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
                              ? `⚡ MCP 半验证通过 (${lit?.clientName || "client"})`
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

        {/* Modules B, C, D: Connected Platforms */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              模块 B / C / D：平台授权绑定与数据同步
            </h2>
            <p className="text-xs text-slate-400">
              全部采用官方 OAuth / 公开接口最小权限读取，令牌 AES-256-GCM 加密存储，每天自动刷新一次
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
                模块 F：个人自述信息与模块公开开关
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
              {saving ? "保存中..." : "保存全部更改"}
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
                ["showProducts", "显示独立产品链接"],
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

      {/* MCP Verification Modal */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  通过远程 MCP 点亮「{verifyModal.tool.name}」
                </h3>
                <p className="text-xs text-slate-400">
                  一次性验证码有效期 10 分钟 · 绝不读取任何对话内容
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {verifyStatus?.verified ? (
              <div className="my-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 text-center space-y-2">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <div className="text-lg font-bold text-white">
                  🎉 {verifyModal.tool.name} 已成功点亮！
                </div>
                <p className="text-xs text-slate-300">
                  服务端已收到 MCP 握手信息：
                  <code className="mx-1 rounded bg-slate-950 px-2 py-0.5 text-cyan-300">
                    {verifyStatus.clientName || "unknown"}{" "}
                    {verifyStatus.clientVersion || ""}
                  </code>
                </p>
                {verifyStatus.needsReview && (
                  <p className="mx-auto max-w-md rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
                    <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                    注：客户端上报名称与「{verifyModal.tool.name}」预设特征不一致，已照常点亮并标记为「待复核」。
                  </p>
                )}
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={() => setVerifyModal(null)}
                    className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950"
                  >
                    完成并返回编辑台
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                {/* Step 1: Add Remote MCP Server */}
                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="font-semibold text-cyan-300">
                    第一步：在 {verifyModal.tool.name} 中添加我们的远程 HTTP MCP 服务
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-[11px] text-slate-200">
                    <span className="truncate">{verifyModal.mcpUrl}</span>
                    <button
                      type="button"
                      onClick={() => copyText("url", verifyModal.mcpUrl)}
                      className="ml-2 shrink-0 text-cyan-400 hover:underline"
                    >
                      {copiedKey === "url" ? "已复制" : "复制地址"}
                    </button>
                  </div>

                  {verifyModal.setupGuide.cliCommand && (
                    <div>
                      <div className="mb-1 text-[11px] text-slate-400">
                        快捷终端添加命令：
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-black/70 px-3 py-2 font-mono text-[11px] text-emerald-300">
                        <span className="overflow-x-auto">
                          {verifyModal.setupGuide.cliCommand}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              "cli",
                              verifyModal.setupGuide.cliCommand || ""
                            )
                          }
                          className="ml-2 shrink-0 text-slate-300 hover:text-white"
                        >
                          {copiedKey === "cli" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {verifyModal.setupGuide.configSnippet && (
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                        <span>
                          配置文件（{verifyModal.setupGuide.configPath || "MCP Config"}）：
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(
                              "snippet",
                              verifyModal.setupGuide.configSnippet || ""
                            )
                          }
                          className="text-cyan-400 hover:underline"
                        >
                          {copiedKey === "snippet" ? "已复制配置" : "复制配置"}
                        </button>
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-black/70 p-3 font-mono text-[11px] text-slate-300">
                        {verifyModal.setupGuide.configSnippet}
                      </pre>
                    </div>
                  )}

                  {verifyModal.setupGuide.notes && (
                    <div className="rounded bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      💡 {verifyModal.setupGuide.notes}
                    </div>
                  )}
                </div>

                {/* Step 2: Copy Prompt & Verify */}
                <div className="space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-300">
                      第二步：复制下方指令发送给 {verifyModal.tool.name}
                    </span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-sm font-bold text-emerald-300">
                      {verifyModal.code}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950 p-3">
                    <span className="font-medium text-white">
                      {verifyModal.promptInstruction}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("prompt", verifyModal.promptInstruction)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      {copiedKey === "prompt" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制指令</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    <span>
                      正在实时等待你的 AI 工具调用 verify({verifyModal.code})，验证完成后本窗口将自动点亮...
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
