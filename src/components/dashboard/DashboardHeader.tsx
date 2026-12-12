"use client";

import Link from "next/link";
import { Check, Copy, ExternalLink, RefreshCw } from "lucide-react";

const QUICK_LINKS = [
  { href: "#profile-editor", label: "Profile" },
  { href: "#toolkit-editor", label: "Toolkit" },
  { href: "#creations-editor", label: "Creations" },
  { href: "#services-editor", label: "Services" },
  { href: "#discovery-editor", label: "Discovery" },
  { href: "#accounts-editor", label: "Accounts" },
];

export function DashboardHeader({
  username,
  copied,
  onCopyUrl,
  syncing,
  onRefreshAll,
}: {
  username: string;
  copied: boolean;
  onCopyUrl: () => void;
  syncing: boolean;
  onRefreshAll: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6">
        <div>
          <p className="eyebrow">EDITOR STUDIO</p>
          <h1 className="text-2xl font-medium text-[#111] sm:text-3xl">
            Make yourself at home.
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#666]">
            <span>Your public page:</span>
            <Link
              href={`/u/${username}`}
              className="mono font-medium text-[#2d5d41] underline underline-offset-4 hover:text-[#111]"
            >
              /u/{username} ↗
            </Link>
            <button
              type="button"
              onClick={onCopyUrl}
              className="inline-flex items-center gap-1 rounded-md border border-[#e2e2e2] bg-[#fafafa] px-2 py-0.5 text-[11px] text-[#333] transition hover:bg-[#efefef]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#2d5d41]" />
                  <span className="text-[#2d5d41]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefreshAll}
            disabled={syncing}
            className="btn soft !min-h-[42px] !px-4 !py-2 !text-xs disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            <span>Refresh connected accounts</span>
          </button>
          <Link
            href={`/u/${username}`}
            className="btn black !min-h-[42px] !px-4 !py-2 !text-xs"
          >
            <span>Preview your page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <nav
        aria-label="Editor sections"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {QUICK_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-full border border-[#e2e2e2] bg-white px-3.5 py-1.5 text-xs font-medium text-[#444] transition hover:border-[#999] hover:text-[#111]"
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
