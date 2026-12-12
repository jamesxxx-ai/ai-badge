"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ServicesEditor } from "@/components/ServicesEditor";
import { AiCreationsEditor } from "@/components/AiCreationsEditor";
import {
  VerificationDialog,
  createVerification,
  type VerificationData,
} from "@/components/VerificationDialog";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import {
  ProfileFormSection,
  type ProductItem,
  type AwardItem,
} from "@/components/dashboard/ProfileFormSection";
import {
  ToolkitSection,
  type CatalogTool,
  type ToolLight,
} from "@/components/dashboard/ToolkitSection";
import { DiscoverabilitySection } from "@/components/dashboard/DiscoverabilitySection";
import {
  ConnectedAccountsSection,
  type ConnectedAccountRow,
} from "@/components/dashboard/ConnectedAccountsSection";
import { DangerZoneSection } from "@/components/dashboard/DangerZoneSection";
import type { computeDiscoverability } from "@/lib/discoverability";
import type { AiCreation } from "@/lib/ai-creations";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const [verifyModal, setVerifyModal] = useState<VerificationData | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [specialtiesText, setSpecialtiesText] = useState("");
  const [currentStatus, setCurrentStatus] = useState("HIDDEN");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [awards, setAwards] = useState<AwardItem[]>([]);
  const [visibility, setVisibility] = useState<Record<string, boolean>>({});

  const [ghHandleInput, setGhHandleInput] = useState("");
  const [hfHandleInput, setHfHandleInput] = useState("");
  const [syncingPlatform, setSyncingPlatform] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [generatingVerification, setGeneratingVerification] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchMe = useCallback(
    async (hydrateForm = true) => {
      const res = await fetch("/api/me");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        throw new Error(
          "Could not load your profile. Please refresh and try again."
        );
      }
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
        setVisibility(
          Object.fromEntries(
            Object.entries(prof.visibility || {}).filter(
              ([, value]) => typeof value === "boolean"
            )
          ) as Record<string, boolean>
        );
        if (prof.github?.githubUsername) {
          setGhHandleInput(prof.github.githubUsername);
        }
        if (prof.huggingFace?.hfUsername) {
          setHfHandleInput(prof.huggingFace.hfUsername);
        }
      }
      setLoading(false);
    },
    [router]
  );

  useEffect(() => {
    fetchMe().catch(() =>
      setLoadError("Profile failed to load. Please refresh.")
    );
  }, [fetchMe]);

  const handleOpenVerify = async (toolId: string) => {
    if (generatingVerification) return;
    setGeneratingVerification(true);
    try {
      setVerifyModal(await createVerification(toolId));
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Connection failed. Please try again."
      );
    } finally {
      setGeneratingVerification(false);
    }
  };

  const handleToolAction = async (
    action: "self_light" | "unlight" | "toggle_public",
    toolId: string,
    isPublic?: boolean
  ) => {
    try {
      const res = await fetch("/api/me/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, toolId, isPublic }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Update failed");
      await fetchMe(false);
      showToast("Tool status updated");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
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
      if (!res.ok) {
        throw new Error(
          (await res.json()).error || "Could not save. Please try again."
        );
      }
      showToast("Profile and visibility settings saved");
      await fetchMe();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Network error. Your changes have not been saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVis = async (key: string) => {
    const nextValue = !visibility[key];
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: { [key]: nextValue } }),
      });
      if (!res.ok) {
        throw new Error(
          (await res.json()).error || "Could not save visibility settings"
        );
      }
      setVisibility((previous) => ({ ...previous, [key]: nextValue }));
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Network error. Settings were not saved."
      );
    }
  };

  const handleAccountPublicToggle = async (
    provider: string,
    isPublic: boolean
  ) => {
    try {
      const res = await fetch("/api/me/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, isPublic }),
      });
      if (!res.ok) {
        throw new Error(
          (await res.json()).error || "Could not save visibility settings"
        );
      }
      await fetchMe(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
  };

  const handleUnbindAccount = async (provider: string) => {
    if (
      !confirm(
        `Disconnect ${provider} and permanently remove its stored access tokens?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/me/accounts?provider=${provider}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error((await res.json()).error || "Could not disconnect");
      }
      await fetchMe(false);
      showToast(`Disconnected ${provider}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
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
        showToast(json.error || "Sync failed");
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
      const res = await fetch("/api/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: confirmed }),
      });
      if (!res.ok) {
        throw new Error(
          (await res.json()).error || "Could not delete. Please try again."
        );
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Network error. Please try again."
      );
    }
  };

  if (loadError) {
    return (
      <div role="alert" className="p-10 text-center text-sm text-[#a92f39]">
        {loadError}
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[#666]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your editor…
      </div>
    );
  }

  const profile = data.profile as {
    user: { username: string; displayName: string };
    selfReported: { creations: AiCreation[] };
    toolsWall: {
      catalog: CatalogTool[];
      lights: ToolLight[];
    };
  };

  const connectedAccounts = (data.connectedAccounts || []) as ConnectedAccountRow[];
  const lightMap = new Map(
    profile.toolsWall.lights.map((l) => [l.toolId, l])
  );
  const discoverability = data?.discoverability as
    | ReturnType<typeof computeDiscoverability>
    | undefined;
  const accountMap = new Map(
    connectedAccounts.map((a) => [a.provider, a])
  );

  const copyPublicUrl = async () => {
    try {
      const fullUrl = new URL(
        `/u/${profile.user.username}`,
        window.location.origin
      ).href;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      showToast("Could not copy URL. Copy it from your browser address bar.");
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Navbar currentUser={profile.user} isAdmin={Boolean(data.isAdmin)} />

      <div className="toast" role="status" aria-live="polite">
        {toast || ""}
      </div>

      <main
        id="main"
        className="here-dashboard mx-auto max-w-4xl space-y-6 px-4 pb-16 pt-8 sm:px-6 sm:pt-12"
      >
        <DashboardHeader
          username={profile.user.username}
          copied={copiedUrl}
          onCopyUrl={copyPublicUrl}
          syncing={syncingPlatform === "refresh_all"}
          onRefreshAll={() => handleSyncPublic("refresh_all")}
        />

        <ProfileFormSection
          username={profile.user.username}
          saving={saving}
          onSubmit={handleSaveProfile}
          displayName={displayName}
          setDisplayName={setDisplayName}
          currentStatus={currentStatus}
          setCurrentStatus={setCurrentStatus}
          city={city}
          setCity={setCity}
          linkedinUrl={linkedinUrl}
          setLinkedinUrl={setLinkedinUrl}
          bio={bio}
          setBio={setBio}
          specialtiesText={specialtiesText}
          setSpecialtiesText={setSpecialtiesText}
          products={products}
          setProducts={setProducts}
          awards={awards}
          setAwards={setAwards}
          visibility={visibility}
          onToggleVis={handleToggleVis}
        />

        <ToolkitSection
          catalog={profile.toolsWall.catalog}
          lightMap={lightMap}
          sectionVisible={visibility.showToolsWall !== false}
          generatingVerification={generatingVerification}
          onToggleSectionVis={() => handleToggleVis("showToolsWall")}
          onOpenVerify={handleOpenVerify}
          onToolAction={handleToolAction}
        />

        <AiCreationsEditor
          key={profile.user.username}
          initialItems={profile.selfReported.creations || []}
          username={profile.user.username}
          sectionVisible={visibility.showCreations !== false}
        />

        <ServicesEditor onSaved={() => fetchMe(false)} />

        <DiscoverabilitySection
          username={profile.user.username}
          discoverability={discoverability}
          visibility={visibility}
          onToggleDiscoverable={() => handleToggleVis("discoverable")}
        />

        <ConnectedAccountsSection
          accountMap={accountMap}
          enableDevAuth={Boolean(data.enableDevAuth)}
          ghHandleInput={ghHandleInput}
          setGhHandleInput={setGhHandleInput}
          hfHandleInput={hfHandleInput}
          setHfHandleInput={setHfHandleInput}
          syncingPlatform={syncingPlatform}
          onSyncPublic={handleSyncPublic}
          onTogglePublic={handleAccountPublicToggle}
          onUnbind={handleUnbindAccount}
        />

        <DangerZoneSection onDelete={handleDeleteAccount} />
      </main>

      {verifyModal && (
        <VerificationDialog
          key={verifyModal.id}
          initial={verifyModal}
          username={profile.user.username}
          onClose={() => setVerifyModal(null)}
          onVerified={() => void fetchMe(false)}
        />
      )}
    </div>
  );
}
