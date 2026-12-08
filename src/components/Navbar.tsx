"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Settings, Shield, LogOut, ExternalLink } from "lucide-react";
import { BrandWordmark } from "./BrandWordmark";

export function Navbar({
  currentUser,
  isAdmin = false,
}: {
  currentUser?: { username: string; displayName: string } | null;
  isAdmin?: boolean;
}) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            aria-label="Here 首页"
            className="flex shrink-0 items-center py-2"
          >
            <BrandWordmark />
          </Link>

          <nav className="hidden items-center gap-4 text-xs font-medium text-slate-400 sm:flex">
            <Link href="/u/alexchen" className="hover:text-white transition">
              主页示例
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              隐私与安全说明
            </Link>
            <Link href="/docs" className="hover:text-white transition">Agent 接入</Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>管理后台</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          {currentUser ? (
            <>
              <Link
                href={`/u/${currentUser.username}`}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:border-slate-600 hover:text-white transition"
              >
                <span>我的主页</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>编辑与验证</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="退出登录"
                className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <Link
              href="/#login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-slate-200 transition"
            >
              <span>创建我的主页</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
