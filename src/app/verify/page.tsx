import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { VerificationWorkbench } from "@/components/VerificationWorkbench";
import { getCurrentUser } from "@/lib/auth";
import { isPublicPreview } from "@/lib/deployment-mode";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
export const dynamic = "force-dynamic";
export const metadata = { title: "Connect your AI tools · Here", description: "Record a real MCP connection with a visible source and timestamp." };
export default async function VerifyPage() {
  const user = await getCurrentUser();
  const base = process.env.NEXT_PUBLIC_APP_URL || await getDynamicAppBaseUrl();
  return <div className="min-h-screen"><Navbar currentUser={user ? { username: user.username, displayName: user.displayName } : null}/><main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14"><Link href="/" className="text-xs text-slate-400 hover:text-white">← Back to Here</Link><header className="mb-8 mt-6"><p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">HERE / MCP</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">One real connection. Part of your story.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">Choose your tool and give it the verification code. We record this connection and display its source and time on your page.</p></header><VerificationWorkbench available={!isPublicPreview()} username={user?.username} endpoint={`${base.replace(/\/$/, "")}/api/mcp`}/></main></div>;
}
