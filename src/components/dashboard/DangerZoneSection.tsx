"use client";

import { Trash2 } from "lucide-react";

export function DangerZoneSection({ onDelete }: { onDelete: () => void }) {
  return (
    <section className="rounded-2xl border border-[#efd1d4] bg-[#fff8f8] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-[#a92f39]">
            Delete account &amp; data
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#666]">
            Permanently delete your account, encrypted OAuth tokens, tool
            connections, verification history, and metric snapshots. This cannot
            be undone.
          </p>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#e3b4b9] bg-white px-4 py-2 text-xs font-semibold text-[#a92f39] transition hover:bg-[#fdf0f1]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete account and all data</span>
        </button>
      </div>
    </section>
  );
}
