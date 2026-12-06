import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { VerificationWorkbench } from "@/components/VerificationWorkbench";
import { getCurrentUser } from "@/lib/auth";
import { isPublicPreview } from "@/lib/deployment-mode";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export const metadata = { title: "点亮你的 AI 工具 · AI Badge", description: "通过一次 MCP 连接，为你的 AI 工具留下可查看的验证记录。" };
export default async function VerifyPage() {
  const user = await getCurrentUser();
  const base = process.env.NEXT_PUBLIC_APP_URL || await getDynamicAppBaseUrl();
  return <div className="min-h-screen"><Navbar currentUser={user ? { username: user.username, displayName: user.displayName } : null}/><main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"><Link href="/" className="text-xs text-slate-400 hover:text-white">← 返回 AI Badge</Link><header className="mb-8 mt-6"><p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">AI BADGE / MCP</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">用一次真实连接，点亮你的工具。</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">选择工具，把验证码交给它。我们记录这一次连接，并将来源与时间展示在你的名片上。</p></header><VerificationWorkbench available={!isPublicPreview()} username={user?.username} endpoint={`${base.replace(/\/$/, "")}/api/mcp`}/></main></div>;
}
