"use client";

import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import { CheckCircle2, Sparkles, UserPen, Info } from "lucide-react";

export type ProvenanceTier = "VERIFIED" | "SEMI_VERIFIED" | "SELF_REPORTED";
export const DemoProvenanceContext = createContext(false);

export interface ProvenanceBadgeProps {
  tier: ProvenanceTier;
  source: string;
  method?: string;
  updatedAt?: string | null;
  extraNote?: string | null;
  compact?: boolean;
}

export function ProvenanceBadge({
  tier,
  source,
  method,
  updatedAt,
  extraNote,
  compact = false,
}: ProvenanceBadgeProps) {
  const [open, setOpen] = useState(false);
  const [shiftX, setShiftX] = useState(0);
  const isDemo = useContext(DemoProvenanceContext);
  const ref = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setShiftX(0);
      return;
    }
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !popoverRef.current) return;
    const rect = popoverRef.current.getBoundingClientRect();
    const pad = 12;
    let delta = 0;
    if (rect.right > window.innerWidth - pad) {
      delta = window.innerWidth - pad - rect.right;
    }
    if (rect.left + delta < pad) {
      delta = pad - rect.left;
    }
    if (delta !== 0) setShiftX(Math.round(delta));
  }, [open]);

  const config = {
    VERIFIED: {
      label: "Verified",
      icon: CheckCircle2,
      classes:
        "bg-[#e6f4ec] text-[#166534] border-[#bddcc9] hover:bg-[#d8ede1]",
      defaultMethod: "Official OAuth authorization / public API verification",
    },
    SEMI_VERIFIED: {
      label: "MCP connections",
      icon: Sparkles,
      classes:
        "bg-[#ebf1f6] text-[#2f4b61] border-[#cbd7e2] hover:bg-[#e1eaf2]",
      defaultMethod:
        "One-time code and MCP handshake. The client reports its own name; this does not certify identity, a subscription, or usage duration.",
    },
    SELF_REPORTED: {
      label: "Self-reported",
      icon: UserPen,
      classes:
        "bg-[#f3f2ed] text-[#5c635f] border-[#d9d7cf] border-dashed hover:bg-[#eae8e0]",
      defaultMethod: "Self-reported by the user; not independently verified",
    },
  }[tier];

  const Icon = config.icon;
  const formattedTime = updatedAt
    ? new Date(updatedAt).toLocaleString("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Just now / live";

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title="View source and update time"
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer select-none ${config.classes}`}
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span>{isDemo ? `Example · ${config.label}` : config.label}</span>
        {!compact && <Info className="h-2.5 w-2.5 opacity-60" />}
      </button>

      {open && (
        <div
          ref={popoverRef}
          onClick={(e) => e.stopPropagation()}
          style={shiftX ? { transform: `translateX(${shiftX}px)` } : undefined}
          className="absolute left-0 top-full z-50 mt-1.5 w-64 max-w-[calc(100vw-24px)] rounded-xl border border-[#dcdcdc] bg-white p-3.5 text-xs text-[#222] shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#ececec] pb-1.5">
            <span className="font-semibold text-[#111]">Data provenance</span>
            <span className="text-[11px] text-[#666]">{config.label}</span>
          </div>
          <div className="space-y-1.5 text-[11px] leading-relaxed">
            {isDemo && (
              <p className="mb-2 rounded-md border border-[#ead9b7] bg-[#fcf8ee] px-2 py-1 text-[#7d581c]">
                This is a synthetic example. No real account was read or verified.
              </p>
            )}
            <div>
              <span className="text-[#666]">Source: </span>
              <span className="text-[#111]">{source}</span>
            </div>
            <div>
              <span className="text-[#666]">Method: </span>
              <span className="text-[#333]">
                {method || config.defaultMethod}
              </span>
            </div>
            {tier !== "SELF_REPORTED" && (
              <div>
                <span className="text-[#666]">Updated: </span>
                <span className="text-[#333]">{formattedTime}</span>
              </div>
            )}
            {extraNote && (
              <div className="mt-1 rounded-md bg-[#f5f5f5] px-2 py-1.5 text-[#555]">
                {extraNote}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
