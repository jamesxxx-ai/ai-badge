"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Terminal, ArrowRight, AlertCircle } from "lucide-react";

export function LoginActionPanel({
  xConfigured,
  githubConfigured,
  oauthError,
  enableDevAuth,
  oauthMissingProvider,
}: {
  xConfigured: boolean;
  githubConfigured: boolean;
  oauthError?: string;
  enableDevAuth: boolean;
  oauthMissingProvider?: string | null;
}) {
  const router = useRouter();
  const [devUsername, setDevUsername] = useState("alexchen");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: devUsername }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "登录失败");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setErr("网络请求失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login" className="mx-auto mt-7 max-w-xl space-y-4">
      {oauthError && <p role="alert" className="rounded-xl bg-amber-500/10 p-3 text-xs leading-6 text-amber-200">登录未完成或会话已过期，请重新登录。若刚才取消了授权，可以再次尝试。</p>}
      {oauthMissingProvider && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-left text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            当前环境尚未在 <code>.env</code> 中配置{" "}
            <strong className="uppercase">{oauthMissingProvider}</strong>{" "}
            开发者密钥（详见 README 配置步骤）。本地体验可直接使用下方开发快捷登录！
          </span>
        </div>
      )}

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/try" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 sm:w-auto">
          体验我的 AI 名片 <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/u/alexchen" className="inline-flex w-full items-center justify-center rounded-xl border border-slate-700 px-6 py-3 text-sm font-medium text-white transition hover:border-slate-400 sm:w-auto">
          看看完整示例
        </Link>
      </div>
      {!xConfigured && !githubConfigured && !enableDevAuth && <p className="text-xs leading-6 text-slate-400">公开体验版 · 无需登录<br />可以试填名片与查看示例；真实账号绑定和 MCP 验证尚未开放。</p>}
      {githubConfigured && <div className="flex justify-center"><a href="/api/auth/oauth/github/start" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-950 hover:bg-slate-200">用 GitHub 登录，生成我的 Agent 名片 →</a></div>}
      {githubConfigured && <p className="text-xs text-slate-400">仅访问公开资料，不申请私有仓库或邮箱权限。</p>}
      {xConfigured && <div className="flex justify-center">
        <a
          href="/api/auth/oauth/x/start"
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-white/10 hover:bg-slate-200 transition sm:w-auto"
        >
          <span className="text-base font-black leading-none">𝕏</span>
          <span>用 X 登录并认领主页</span>
          {!xConfigured && (
            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
              需配密钥
            </span>
          )}
        </a>
      </div>}

      {enableDevAuth && (
        <form
          onSubmit={handleDevLogin}
          className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 text-left backdrop-blur"
        >
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-300">
            <Terminal className="h-3.5 w-3.5" />
            <span>本地开发免密钥体验通道（ENABLE_DEV_AUTH=true）</span>
          </div>
          <p className="mb-3 text-xs text-slate-400">
            输入任意用户名直接进入编辑台，可完整测试真实 AI 工具远程 MCP 验证码点亮、真实 GitHub 账号拉取与管理后台：
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={devUsername}
              onChange={(e) => setDevUsername(e.target.value)}
              placeholder="输入用户名，如 alexchen 或你的名字"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
            >
              <span>{loading ? "登录中..." : "进入编辑台"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
        </form>
      )}
    </div>
  );
}
