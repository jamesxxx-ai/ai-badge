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
      router.push("/login");
      return;
    }
    if (!res.ok) throw new Error("Could not load your profile. Please refresh and try again.");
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
  useEffect(() => { fetchMe().catch(() => setLoadError("Profile failed to load. Please refresh.")); }, [fetchMe]);

  const copyText = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); } catch { showToast("Could not copy. Select the content and copy it manually."); return; }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const [generatingVerification, setGeneratingVerification] = useState(false);
  const handleOpenVerify = async (toolId: string) => {
    if (generatingVerification) return;
    setGeneratingVerification(true);
    try { setVerifyModal(await createVerification(toolId)); }
    catch (err) { showToast(err instanceof Error ? err.message : "Connection failed. Please try again."); }
    finally { setGeneratingVerification(false); }
  };

  const handleToolAction = async (
    action: "self_light" | "unlight" | "toggle_public",
    toolId: string,
    isPublic?: boolean
  ) => {
    try {
      const res = await fetch("/api/me/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, toolId, isPublic }) });
      if (!res.ok) throw new Error((await res.json()).error || "Update failed");
      await fetchMe(false); showToast("Tool status updated");
    } catch (err) { showToast(err instanceof Error ? err.message : "Network error. Please try again."); }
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
      if (!res.ok) throw new Error((await res.json()).error || "Could not save. Please try again.");
      showToast("Profile and visibility settings saved");
      await fetchMe();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Network error. Your changes have not been saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVis = async (key: string) => {
    const nextValue = !visibility[key];
    try {
      const res = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visibility: { [key]: nextValue } }) });
      if (!res.ok) throw new Error((await res.json()).error || "Could not save visibility settings");
      setVisibility(previous => ({ ...previous, [key]: nextValue }));
    } catch (err) { showToast(err instanceof Error ? err.message : "Network error. Settings were not saved."); }
  };

  const handleAccountPublicToggle = async (provider: string, isPublic: boolean) => {
    try {
      const res = await fetch("/api/me/accounts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, isPublic }) });
      if (!res.ok) throw new Error((await res.json()).error || "Could not save visibility settings");
      await fetchMe(false);
    } catch (err) { showToast(err instanceof Error ? err.message : "Network error. Please try again."); }
  };

  const handleUnbindAccount = async (provider: string) => {
    if (!confirm(`Disconnect ${provider} and permanently remove its stored access tokens?`)) return;
    try {
      const res = await fetch(`/api/me/accounts?provider=${provider}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error || "Could not disconnect");
      await fetchMe(false); showToast(`Disconnected ${provider}`);
    } catch (err) { showToast(err instanceof Error ? err.message : "Network error. Please try again."); }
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
        showToast(`⚠️ ${json.error || "Sync failed"}`);
      } else {
        showToast("Platform data synced successfully");
        await fetchMe();
      }
    } finally {
      setSyncingPlatform(null);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = prompt(
      "This permanently deletes your account, encrypted tokens, connection records, and metric snapshots. Type DELETE to confirm:"
    );
    if (confirmed !== "DELETE") return;
    try {
      const res = await fetch("/api/me", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: confirmed }) });
      if (!res.ok) throw new Error((await res.json()).error || "Could not delete. Please try again.");
      router.push("/"); router.refresh();
    } catch (err) { showToast(err instanceof Error ? err.message : "Network error. Please try again."); }
  };

  if (loadError) return <div role="alert" className="p-10 text-center text-red-300">{loadError}</div>;
  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your editor…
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

      <main className="here-dashboard mx-auto max-w-4xl space-y-8 px-4 py-16 sm:px-6">
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div>
            <h1 className="text-xl font-bold text-white">
              Make yourself at home.
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              Your public page:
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
              <span>Refresh connected accounts</span>
            </button>
            <Link
              href={`/u/${profile.user.username}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
            >
              <span>Preview your page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Module F: Self-Reported Info & Visibility Settings */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Your profile & visibility
              </h2>
              <p className="text-xs text-slate-400">
                Everything you enter here is labeled as self-reported on your public page.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Display name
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
                Work status (self-reported)
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="HIDDEN">Hide status</option>
                <option value="HIRING">🔥 Hiring AI talent</option>
                <option value="OPEN_TO_GIGS">⚡ Open to consulting / independent work</option>
                <option value="JOB_SEEKING">🎯 Looking for an AI role</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Location (self-reported)
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. London / Singapore / Remote"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                LinkedIn profile URL (shown with your LinkedIn connection)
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
              Bio (self-reported)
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
              Specialties (comma-separated, self-reported)
            </label>
            <input
              type="text"
              value={specialtiesText}
              onChange={(e) => setSpecialtiesText(e.target.value)}
              placeholder="MCP Servers, AI Agents, RAG, Next.js"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <details className="dashboard-advanced"><summary>Projects, awards &amp; privacy</summary>          {/* Product Links */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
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
                className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add project
              </button>
            </div>
            {products.map((p, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-3">
                <input
                  placeholder="Project name"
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
                    placeholder="One-line description"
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
                className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add award
              </button>
            </div>
            {awards.map((aw, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-4">
                <input
                  placeholder="Event name"
                  value={aw.event}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, event: e.target.value };
                    setAwards(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <input
                  placeholder="Award (e.g. First place)"
                  value={aw.award}
                  onChange={(e) => {
                    const next = [...awards];
                    next[idx] = { ...aw, award: e.target.value };
                    setAwards(next);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                />
                <input
                  placeholder="Project name"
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
                    placeholder="Year"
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
              Visibility settings (hidden fields will not appear at /u/{profile.user.username} )
            </h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {[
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
</details>        </form>

        <details className="dashboard-advanced"><summary>Your AI toolkit</summary>        {/* Module A: AI Tools Light-up Wall */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Your AI toolkit
              </h2>
              <p className="text-xs text-slate-400">
                Select “Verify” to generate a one-time code valid for 10 minutes, then call{" "}
                <code className="text-cyan-300">ai-badge.verify</code> in your AI tool to record an MCP connection.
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
                  <span>Section is public</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                  <span>Section is hidden</span>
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
                              ? `⚡ MCP connection verified (${lit?.clientName || "client"})`
                              : isSelf
                              ? "📝 Self-reported use"
                              : "Not connected"}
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
                          title={lit.isPublic ? "Hide tool" : "Make public"}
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
                        <span>{isVerified ? "Verify again to update the timestamp" : "Verify with MCP"}</span>
                      </button>
                    )}

                    {!lit && (
                      <button
                        type="button"
                        onClick={() => handleToolAction("self_light", tool.id)}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white transition"
                      >
                        Mark as used (self-reported)
                      </button>
                    )}

                    {lit && (
                      <button
                        type="button"
                        onClick={() => handleToolAction("unlight", tool.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs text-slate-500 hover:text-red-400 transition"
                      >
                        Remove connection
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section></details>

        <AiCreationsEditor
          key={profile.user.username}
          initialItems={profile.selfReported.creations || []}
          username={profile.user.username}
          sectionVisible={visibility.showCreations !== false}
        />

        <ServicesEditor onSaved={() => fetchMe(false)} />
        <section className="rounded-2xl border border-cyan-500/30 bg-slate-900/60 p-5">
          <h2 className="text-lg font-semibold">Let agents discover you</h2>
          {discoverability && <div className="my-4 rounded-xl border border-slate-700 p-4"><p>Agent discoverability:{discoverability.score}/100 (based on saved public fields only)</p><p className="mt-2 text-xs text-slate-400">{discoverability.note}</p><ul className="mt-3 space-y-1 text-sm text-slate-300">{discoverability.nextSteps.slice(0,4).map(s=><li key={s.action}>{s.action} +{s.points}</li>)}</ul></div>}
          <p className="my-3 text-sm leading-6 text-slate-300">Off by default. Search may show your name, public biography, skills, service count, verification summary, and availability. Enable agent reading and publish a biography or skills first. Turning this off prevents future search results but cannot recall downloaded content. Anyone with your link can still visit your public page; noindex is a request to search engines.</p>
          <label className="flex items-center gap-2"><input type="checkbox" checked={visibility.discoverable === true} onChange={()=>handleToggleVis("discoverable")} /> Allow discovery by need</label>
          {visibility.discoverable && visibility.allowAgentRead && visibility.showDiscoverScore !== false && <CopyShareLink url={`/u/${profile.user.username}/score`} />}
          {visibility.discoverable && visibility.allowAgentRead && visibility.showDiscoverScore !== false && <Link href={`/u/${profile.user.username}/score`} className="mt-4 inline-block text-cyan-300 underline">View and share your discoverability score →</Link>}
        </section>

        <details className="dashboard-advanced"><summary>Connected accounts</summary>        {/* Modules B, C, D: Connected Platforms */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">
              Connected accounts
            </h2>
            <p className="text-xs text-slate-400">
              Official OAuth and public APIs with minimal permissions. Tokens are encrypted with AES-256-GCM. Metrics show the latest successful verification time.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                key: "X",
                slug: "x",
                title: "X (Twitter) account",
                desc: "OAuth 2.0 access to your username, follower count, following count, and post count",
              },
              {
                key: "GITHUB",
                slug: "github",
                title: "GitHub & open-source AI work",
                desc: "Minimal public read-only access: stars, top repositories, external merged PRs, AI and MCP projects, and annual activity",
              },
              {
                key: "HUGGINGFACE",
                slug: "huggingface",
                title: "Hugging Face",
                desc: "Official OAuth connection: public models, datasets, Spaces, likes, and downloads",
              },
              {
                key: "YOUTUBE",
                slug: "youtube",
                title: "YouTube channel",
                desc: "Google OAuth (youtube.readonly): your channel's subscribers, videos, and total views",
              },
              {
                key: "LINKEDIN",
                slug: "linkedin",
                title: "LinkedIn account ownership",
                desc: "Official Sign In with LinkedIn (OIDC) checks account ownership and provides a profile link. No page scraping.",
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
                          Connected @{bound.username || bound.displayName}
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                          Not connected
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                    {bound?.lastSyncStatus === "REAUTH_REQUIRED" && <p className="mt-2 text-xs text-amber-300">Authorization expired. Reconnect to restore verification; the public status has been downgraded.</p>}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`/api/auth/oauth/${item.slug}/start`}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 transition"
                    >
                      {bound ? "Reauthorize with OAuth" : "Connect with OAuth"}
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
                          {bound.isPublic ? "Public" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnbindAccount(item.key)}
                          className="rounded-lg px-2 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                        >
                          Disconnect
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
                Local testing: fetch public GitHub / Hugging Face data by username without an OAuth app
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ghHandleInput}
                    onChange={(e) => setGhHandleInput(e.target.value)}
                    placeholder="GitHub username (e.g. modelcontextprotocol or karpathy)"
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
                      ? "Syncing…"
                      : "Sync GitHub"}
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hfHandleInput}
                    onChange={(e) => setHfHandleInput(e.target.value)}
                    placeholder="Hugging Face username (e.g. Qwen or merve)"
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
                      ? "Syncing…"
                      : "Sync Hugging Face"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section></details>



        {/* Danger Zone: Revoke & Delete All Data */}
        <section className="rounded-2xl border border-red-500/25 bg-red-950/10 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-red-300">
                Delete account & data
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Permanently delete your account, encrypted OAuth tokens, tool connections, verification history, and metric snapshots. This cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/25 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete account and all data</span>
            </button>
          </div>
        </section>
      </main>

      {verifyModal && <VerificationDialog key={verifyModal.id} initial={verifyModal} username={String((data?.profile as { user?: { username?: string } })?.user?.username || "")} onClose={() => setVerifyModal(null)} onVerified={() => void fetchMe(false)} />}

    </div>
  );
}
