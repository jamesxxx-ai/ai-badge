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
        "Admin access required. Sign in with an administrator account configured in ADMIN_USERNAMES."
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
    notify(status === "APPROVED" ? "Approved after manual review" : "Flag retained");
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
    notify("Tool availability updated");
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
      notify("Tool catalog updated");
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
    notify("AI repository and MCP detection rules saved");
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
        Loading admin…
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
          <h1 className="text-2xl font-bold text-white">Here administration</h1>
        </div>

        {/* Overview Metrics */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>Registered users</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-white">
              {metrics.userCount}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sparkles className="h-4 w-4 text-cyan-400" />
              <span>Verified tool connections</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-cyan-300">
              {metrics.totalVerifications}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>Pending reviews (clientInfo mismatch)</span>
            </div>
            <div className="mt-2 text-3xl font-bold text-amber-300">
              {metrics.pendingReviewCount}
            </div>
          </div>
        </div>

        {/* Pending Review Queue */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="mb-1 text-base font-semibold text-white">
            Connection reviews (reported client differs from the selected tool)
          </h2>
          <p className="mb-4 text-xs text-slate-400">
            Connections through generic bridges or other MCP clients may need manual review. Inspect the reported client details before approving a match.
          </p>

          {pendingReviews.length === 0 ? (
            <p className="text-xs text-slate-500">No records need review</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">User</th>
                    <th className="py-2 pr-3">Selected tool</th>
                    <th className="py-2 pr-3">Expected match</th>
                    <th className="py-2 pr-3">Reported clientInfo</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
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
                            <Check className="h-3 w-3" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReview(item.id, "FLAGGED")}
                            className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/30"
                          >
                            <Flag className="h-3 w-3" /> Flag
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
            Recent codes & MCP handshakes
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Tool</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Reported clientInfo</th>
                  <th className="py-2">Created</th>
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
                            Verified{c.needsReview ? " (pending review)" : ""}
                          </span>
                        ) : expired ? (
                          <span className="text-slate-500">Expired</span>
                        ) : (
                          <span className="text-cyan-400">Unused</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-300">
                        {c.clientName
                          ? `${c.clientName} ${c.clientVersion || ""}`
                          : "—"}
                      </td>
                      <td className="py-2 text-slate-500">
                        {new Date(c.createdAt).toLocaleString("en-US")}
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
            AI tool catalog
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
                    Match clientInfo: {t.expectedClientPatterns.join(", ")}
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
                  {t.isActive ? "Enabled" : "Disabled"}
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
              placeholder="Tool name (e.g. Zed)"
              value={newToolName}
              onChange={(e) => setNewToolName(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              required
              placeholder="Slug (e.g. zed)"
              value={newToolSlug}
              onChange={(e) => setNewToolSlug(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              placeholder="Official website URL"
              value={newToolUrl}
              onChange={(e) => setNewToolUrl(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <input
              placeholder="ClientInfo keywords (comma-separated)"
              value={newToolPatterns}
              onChange={(e) => setNewToolPatterns(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" /> Add / update tool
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
                AI repository & MCP server detection rules
              </h2>
              <p className="text-xs text-slate-400">
                Changes apply to future GitHub syncs. Separate keywords with commas.
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950"
            >
              <Save className="h-3.5 w-3.5" /> Save detection rules
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-slate-400">
                AI repository topics:
              </label>
              <input
                value={aiTopics}
                onChange={(e) => setAiTopics(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                AI repository description keywords:
              </label>
              <input
                value={aiKeywords}
                onChange={(e) => setAiKeywords(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                MCP server topics:
              </label>
              <input
                value={mcpTopics}
                onChange={(e) => setMcpTopics(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                MCP server description keywords:
              </label>
              <input
                value={mcpKeywords}
                onChange={(e) => setMcpKeywords(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-400">
                MCP repository name patterns:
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
