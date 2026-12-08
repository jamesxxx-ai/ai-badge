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
            当前暂时无法使用 <strong className="uppercase">{oauthMissingProvider}</strong> 登录，请选择其他登录方式或先查看示例。
          </span>
        </div>
      )}

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        {githubConfigured ? <a href="/api/auth/oauth/github/start" className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100 sm:w-auto">用 GitHub 创建主页<ArrowRight className="h-4 w-4" /></a>
          : xConfigured ? <a href="/api/auth/oauth/x/start" className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100 sm:w-auto">用 X 创建主页 →</a>
          : <Link href="/try" className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-100 sm:w-auto">试着创建主页<ArrowRight className="h-4 w-4" /></Link>}
        <Link href="/u/alexchen" className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-slate-700 px-6 py-3 text-sm font-medium text-white hover:border-slate-400 sm:w-auto">看看完整示例</Link>
      </div>
      {!xConfigured && !githubConfigured && !enableDevAuth && <p className="text-xs leading-6 text-slate-400">当前为合成数据预览，可试填主页；内容不会保存。<br />这个环境不开放真实账号绑定与 MCP 验证。</p>}
      {githubConfigured && <p className="text-xs leading-6 text-slate-400">仅访问 GitHub 公开资料，不申请私有仓库或邮箱权限。</p>}
      {(githubConfigured || xConfigured) && <div className="flex flex-wrap justify-center gap-5 text-xs text-slate-400"><Link href="/try" className="py-2 underline underline-offset-4 hover:text-white">先试填，不登录</Link>{githubConfigured && xConfigured && <a href="/api/auth/oauth/x/start" className="py-2 underline underline-offset-4 hover:text-white">使用 X 登录</a>}</div>}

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
