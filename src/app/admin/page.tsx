"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import {
  Shield,
  Users,
  Sparkles,
  AlertTriangle,
  Check,
  Flag,
  Plus,
  Save,
} from "lucide-react";

export default function AdminPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // AI Repo Rules editable state
  const [aiTopics, setAiTopics] = useState("");
  const [aiKeywords, setAiKeywords] = useState("");
  const [mcpTopics, setMcpTopics] = useState("");
  const [mcpKeywords, setMcpKeywords] = useState("");
  const [mcpNamePatterns, setMcpNamePatterns] = useState("");

  // New Tool quick add state
  const [newToolName, setNewToolName] = useState("");
  const [newToolSlug, setNewToolSlug] = useState("");
  const [newToolUrl, setNewToolUrl] = useState("");
  const [newToolPatterns, setNewToolPatterns] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadAdmin = useCallback(async () => {
    const res = await fetch("/api/admin");
    if (!res.ok) {
      setError(
        "无权访问管理后台（请使用管理员账号如 alexchen 登录，或在 .env 的 ADMIN_USERNAMES 中添加你的用户名）"
      );
      return;
    }
    const json = await res.json();
    setData(json);
    const rules = json.aiRepoRules || {};
    setAiTopics((rules.aiTopics || []).join(", "));
    setAiKeywords((rules.aiKeywords || []).join(", "));
    setMcpTopics((rules.mcpTopics || []).join(", "));
    setMcpKeywords((rules.mcpKeywords || []).join(", "));
    setMcpNamePatterns((rules.mcpNamePatterns || []).join(", "));
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleReview = async (id: string, status: "APPROVED" | "FLAGGED") => {
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_record",
        payload: { id, status },
      }),
    });
    notify(status === "APPROVED" ? "已人工复核通过" : "已保留异常标记");
    await loadAdmin();
  };

  const handleToggleTool = async (id: string, isActive: boolean) => {
    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_tool",
        payload: { id, isActive },
      }),
    });
    notify("工具启用状态已更新");
    await loadAdmin();
  };

  const handleAddTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_tool",
        payload: {
          name: newToolName,
          slug: newToolSlug,
          officialUrl: newToolUrl || "https://example.com",
          expectedClientPatterns: newToolPatterns || newToolSlug,
          supportsMcp: true,
        },
      }),
    });
    if (res.ok) {
      setNewToolName("");
      setNewToolSlug("");
      setNewToolUrl("");
      setNewToolPatterns("");
      notify("✅ 工具清单已更新");
      await loadAdmin();
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const splitClean = (s: string) =>
      s
        .split(/[,，]/)
        .map((x) => x.trim())
        .filter(Boolean);

    await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_ai_rules",
        payload: {
          aiTopics: splitClean(aiTopics),
          aiKeywords: splitClean(aiKeywords),
          mcpTopics: splitClean(mcpTopics),
          mcpKeywords: splitClean(mcpKeywords),
          mcpNamePatterns: splitClean(mcpNamePatterns),
        },
      }),
    });
    notify("✅ AI 仓库与 MCP 识别规则已保存");
  };

  if (error) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="mx-auto max-w-xl p-12 text-center text-sm text-amber-300">
          {error}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        加载管理后台中...
      </div>
    );
  }

  const metrics = data.metrics as {
    userCount: number;
    totalVerifications: number;
    pendingReviewCount: number;
  };
  const pendingReviews = (data.pendingReviews || []) as Array<{
    id: string;
    clientName: string | null;
    clientVersion: string | null;
    reviewStatus: string;
    lastVerifiedAt: string | null;
    user: { username: string; displayName: string };
    tool: { name: string; slug: string; expectedClientPatterns: string[] };
  }>;
  const recentCodes = (data.recentCodes || []) as Array<{
    id: string;
    code: string;
    usedAt: string | null;
    expiresAt: string;
    clientName: string | null;
    clientVersion: string | null;
    needsReview: boolean;
    createdAt: string;
    user: { username: string };
    tool: { name: string };
  }>;
  const tools = (data.tools || []) as Array<{
    id: string;
    slug: string;
    name: string;
    officialUrl: string;
    supportsMcp: boolean;
    expectedClientPatterns: string[];
    testedStatus: string;
    isActive: boolean;
  }>;

  return (
    <div className="min-h-screen pb-16">
      <Navbar isAdmin />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/40 bg-slate-900 px-4 py-3 text-xs text-emerald-200 shadow-2xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-amber-400" />
          <h1 className="text-2xl font-bold text-white">AI Badge 运营管理后台</h1>
        </div>

        {/* Overview Metrics */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>总注册用户数</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-white">
              {metrics.userCount}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>已验证工具点亮总数</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-cyan-300">
              {metrics.totalVerifications}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>待复核记录（clientInfo 不一致）</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-amber-300">
              {metrics.pendingReviewCount}
            </div>
          </div>
        </div>

        {/* Pending Review Queue */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="mb-1 text-base font-semibold text-white">
            待复核点亮记录（clientInfo 与所选工具不一致）
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            当用户通过通用代理桥（如 mcp-remote / mcporter）或其它 MCP 客户端核验时，系统仍为其点亮徽章，同时在此列出供管理员复核。
          </p>

          {pendingReviews.length === 0 ? (
            <p className="text-xs text-slate-500">当前暂无待复核记录</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">用户</th>
                    <th className="py-2 pr-3">所选工具</th>
                    <th className="py-2 pr-3">期望特征</th>
                    <th className="py-2 pr-3">实际上报 clientInfo</th>
                    <th className="py-2 pr-3">状态</th>
                    <th className="py-2">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {pendingReviews.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-mono text-white">
                        @{item.user.username}
                      </td>
                      <td className="py-2.5 pr-3 text-cyan-300">
                        {item.tool.name}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                        {item.tool.expectedClientPatterns.join(" | ")}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-amber-300">
                        {item.clientName || "unknown"}{" "}
                        {item.clientVersion ? `v${item.clientVersion}` : ""}
                      </td>
                      <td className="py-2.5 pr-3">{item.reviewStatus}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleReview(item.id, "APPROVED")}
                            className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-500/30"
                          >
                            <Check className="h-3 w-3" /> 通过
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(item.id, "FLAGGED")}
                            className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/30"
                          >
                            <Flag className="h-3 w-3" /> 标记异常
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Verification Codes Log */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="mb-3 text-base font-semibold text-white">
            最近验证码与 MCP 握手记录
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-3">验证码</th>
                  <th className="py-2 pr-3">用户</th>
                  <th className="py-2 pr-3">工具</th>
                  <th className="py-2 pr-3">状态</th>
                  <th className="py-2 pr-3">上报 clientInfo</th>
                  <th className="py-2">生成时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {recentCodes.map((c) => {
                  const expired =
                    !c.usedAt && new Date(c.expiresAt).getTime() <= Date.now();
                  return (
                    <tr key={c.id}>
                      <td className="py-2 pr-3 font-mono text-slate-200">
                        {c.code}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        @{c.user.username}
                      </td>
                      <td className="py-2 pr-3">{c.tool.name}</td>
                      <td className="py-2 pr-3">
                        {c.usedAt ? (
                          <span className="text-emerald-400">
                            已核验{c.needsReview ? " (待复核)" : ""}
                          </span>
                        ) : expired ? (
                          <span className="text-slate-500">已过期</span>
                        ) : (
                          <span className="text-cyan-400">待使用</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-300">
                        {c.clientName
                          ? `${c.clientName} ${c.clientVersion || ""}`
                          : "—"}
                      </td>
                      <td className="py-2 text-slate-500">
                        {new Date(c.createdAt).toLocaleString("zh-CN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Configurable Tool Catalog Management */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">
            AI 工具清单配置管理
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {tools.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">
                    {t.name}{" "}
                    <span className="font-mono text-[11px] text-slate-500">
                      ({t.slug})
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    匹配 clientInfo: {t.expectedClientPatterns.join(", ")}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleTool(t.id, !t.isActive)}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    t.isActive
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {t.isActive ? "启用中" : "已停用"}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddTool}
            className="grid gap-2 border-t border-slate-800 pt-4 sm:grid-cols-5"
          >
            <input
              required
              placeholder="工具名称 (如 Zed)"
              value={newToolName}
              onChange={(e) => setNewToolName(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              required
              placeholder="slug (如 zed)"
              value={newToolSlug}
              onChange={(e) => setNewToolSlug(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              placeholder="官网 URL"
              value={newToolUrl}
              onChange={(e) => setNewToolUrl(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              placeholder="clientInfo 匹配词 (逗号分隔)"
              value={newToolPatterns}
              onChange={(e) => setNewToolPatterns(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> 新增/更新工具
            </button>
          </form>
        </section>

        {/* Configurable AI & MCP Repo Identification Rules */}
        <form
          onSubmit={handleSaveRules}
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                AI 相关仓库与 MCP 服务识别规则配置
              </h2>
              <p className="text-xs text-slate-400">
                修改后对后续 GitHub 同步立即生效（逗号分隔关键词）
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
            >
              <Save className="h-3.5 w-3.5" /> 保存识别规则
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-slate-400">
                AI 仓库 Topics 标签：
              </label>
              <input
                value={aiTopics}
                onChange={(e) => setAiTopics(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                AI 仓库描述关键词：
              </label>
              <input
                value={aiKeywords}
                onChange={(e) => setAiKeywords(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                发布的 MCP 服务 Topics 标签：
              </label>
              <input
                value={mcpTopics}
                onChange={(e) => setMcpTopics(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                发布的 MCP 服务描述关键词：
              </label>
              <input
                value={mcpKeywords}
                onChange={(e) => setMcpKeywords(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                发布的 MCP 服务仓库名特征：
              </label>
              <input
                value={mcpNamePatterns}
                onChange={(e) => setMcpNamePatterns(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
