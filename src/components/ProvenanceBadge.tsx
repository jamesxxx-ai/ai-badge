"use client";

import React, { createContext, useContext, useState, useRef, useEffect } from "react";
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
  const isDemo = useContext(DemoProvenanceContext);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const config = {
    VERIFIED: {
      label: "已验证",
      icon: CheckCircle2,
      classes:
        "bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25",
      defaultMethod: "官方 OAuth 授权 / 公开 API 直连校验",
    },
    SEMI_VERIFIED: {
      label: "MCP 连接",
      icon: Sparkles,
      classes:
        "bg-cyan-500/15 text-cyan-300 border-cyan-500/35 hover:bg-cyan-500/25",
      defaultMethod: "一次性验证码 + MCP 握手。名称由客户端上报，不代表官方身份、订阅或使用时长认证。",
    },
    SELF_REPORTED: {
      label: "自述",
      icon: UserPen,
      classes:
        "bg-slate-800/80 text-slate-400 border-slate-700 hover:bg-slate-700/80",
      defaultMethod: "用户自主填写声明（未经第三方接口核验）",
    },
  }[tier];

  const Icon = config.icon;
  const formattedTime = updatedAt
    ? new Date(updatedAt).toLocaleString("zh-CN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "刚刚 / 实时";

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title="点击查看数据来源与更新时间"
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition cursor-pointer select-none ${config.classes}`}
      >
        <Icon className="h-3 w-3 shrink-0" />
        <span>{isDemo ? `示例·${config.label}` : config.label}</span>
        {!compact && <Info className="h-2.5 w-2.5 opacity-60" />}
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-slate-700/90 bg-slate-900/95 p-3 text-xs text-slate-200 shadow-2xl backdrop-blur-md"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-semibold text-white">数据可信度溯源</span>
            <span className="text-[11px] text-slate-400">{config.label}</span>
          </div>
          <div className="space-y-1 text-[11px] leading-relaxed">
            {isDemo && <p className="mb-2 text-amber-200">本项为合成示例，未读取真实账号或完成实际验证。</p>}
            <div>
              <span className="text-slate-400">来源：</span>
              <span className="text-slate-100">{source}</span>
            </div>
            <div>
              <span className="text-slate-400">方式：</span>
              <span className="text-slate-200">
                {method || config.defaultMethod}
              </span>
            </div>
            {tier !== "SELF_REPORTED" && (
              <div>
                <span className="text-slate-400">更新于：</span>
                <span className="text-slate-200">{formattedTime}</span>
              </div>
            )}
            {extraNote && (
              <div className="mt-1 rounded bg-slate-800/80 px-2 py-1 text-slate-300">
                {extraNote}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
