"use client";

export type ConnectedAccountRow = {
  provider: string;
  username: string | null;
  displayName: string | null;
  isPublic: boolean;
  lastSyncedAt: string | null;
  lastSyncStatus: string;
};

const PROVIDERS = [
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
];

export function ConnectedAccountsSection({
  accountMap,
  enableDevAuth,
  ghHandleInput,
  setGhHandleInput,
  hfHandleInput,
  setHfHandleInput,
  syncingPlatform,
  onSyncPublic,
  onTogglePublic,
  onUnbind,
}: {
  accountMap: Map<string, ConnectedAccountRow>;
  enableDevAuth: boolean;
  ghHandleInput: string;
  setGhHandleInput: (v: string) => void;
  hfHandleInput: string;
  setHfHandleInput: (v: string) => void;
  syncingPlatform: string | null;
  onSyncPublic: (
    action: "sync_github_public" | "sync_hf_public",
    username?: string
  ) => void;
  onTogglePublic: (provider: string, isPublic: boolean) => void;
  onUnbind: (provider: string) => void;
}) {
  return (
    <details id="accounts-editor" className="dashboard-advanced scroll-mt-28">
      <summary>
        <span>Connected accounts</span>
        <span className="summary-meta">
          <span>{accountMap.size} connected</span>
          <span className="summary-plus" aria-hidden="true">
            +
          </span>
        </span>
      </summary>

      <div className="dashboard-advanced-body space-y-5">
        <p className="text-xs leading-5 text-[#666]">
          Official OAuth and public APIs with minimal permissions. Tokens are
          encrypted with AES-256-GCM. Metrics show the latest successful
          verification time.
        </p>

        <div className="space-y-3">
          {PROVIDERS.map((item) => {
            const bound = accountMap.get(item.key);
            return (
              <div
                key={item.key}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#e6e6e6] bg-[#fafafa] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#111]">
                      {item.title}
                    </span>
                    {bound ? (
                      <span className="rounded-full border border-[#c9ded0] bg-[#e5f0e9] px-2.5 py-0.5 text-[11px] font-medium text-[#2d5d41]">
                        Connected @{bound.username || bound.displayName}
                      </span>
                    ) : (
                      <span className="rounded-full border border-[#e0e0e0] bg-white px-2.5 py-0.5 text-[11px] text-[#666]">
                        Not connected
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[#555]">
                    {item.desc}
                  </p>
                  {bound?.lastSyncStatus === "REAUTH_REQUIRED" && (
                    <p className="mt-2 rounded-lg border border-[#ead9b7] bg-[#fcf8ee] px-2.5 py-1.5 text-xs text-[#7d581c]">
                      Authorization expired. Reconnect to restore verification;
                      the public status has been downgraded.
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={`/api/auth/oauth/${item.slug}/start`}
                    className="inline-flex min-h-[36px] items-center rounded-lg bg-[#111] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#2b2b2b]"
                  >
                    {bound ? "Reauthorize with OAuth" : "Connect with OAuth"}
                  </a>
                  {bound && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onTogglePublic(item.key, !bound.isPublic)
                        }
                        className="min-h-[36px] rounded-lg border border-[#dcdcdc] bg-white px-3 py-1.5 text-xs font-medium text-[#333] hover:bg-[#f0f0f0]"
                      >
                        {bound.isPublic ? "Public" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnbind(item.key)}
                        className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#a92f39] hover:bg-[#fdf2f2]"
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

        {enableDevAuth && (
          <div className="space-y-3 rounded-xl border border-[#c9ded0] bg-[#f4f9f6] p-4">
            <div className="text-xs font-semibold text-[#2d5d41]">
              Local testing: fetch public GitHub / Hugging Face data by username without an OAuth app
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="GitHub username for local sync"
                  value={ghHandleInput}
                  onChange={(e) => setGhHandleInput(e.target.value)}
                  placeholder="GitHub username (e.g. modelcontextprotocol or karpathy)"
                  className="flex-1 rounded-lg border border-[#dcdcdc] bg-white px-3 py-1.5 text-xs text-[#111]"
                />
                <button
                  type="button"
                  disabled={syncingPlatform === "sync_github_public"}
                  onClick={() =>
                    onSyncPublic("sync_github_public", ghHandleInput)
                  }
                  className="rounded-lg bg-[#111] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b2b2b] disabled:opacity-50"
                >
                  {syncingPlatform === "sync_github_public"
                    ? "Syncing…"
                    : "Sync GitHub"}
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Hugging Face username for local sync"
                  value={hfHandleInput}
                  onChange={(e) => setHfHandleInput(e.target.value)}
                  placeholder="Hugging Face username (e.g. Qwen or merve)"
                  className="flex-1 rounded-lg border border-[#dcdcdc] bg-white px-3 py-1.5 text-xs text-[#111]"
                />
                <button
                  type="button"
                  disabled={syncingPlatform === "sync_hf_public"}
                  onClick={() =>
                    onSyncPublic("sync_hf_public", hfHandleInput)
                  }
                  className="rounded-lg bg-[#111] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b2b2b] disabled:opacity-50"
                >
                  {syncingPlatform === "sync_hf_public"
                    ? "Syncing…"
                    : "Sync Hugging Face"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
