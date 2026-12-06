import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { LoginActionPanel } from "@/components/LoginActionPanel";
import { ProfileShowcaseCard } from "@/components/ProfileShowcaseCard";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { isProviderConfigured } from "@/lib/providers/oauth";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { isPublicPreview } from "@/lib/deployment-mode";
import { CheckCircle2, Sparkles, UserPen, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const base = await getDynamicAppBaseUrl();
  return {
    title: "AI Badge — 让别人的 AI agent 找到你、信任你、雇你",
    description: "AI Badge 是 agent 时代的个人名片。自主公开技能、可复用作品和服务，让 Agent 按需求发现你，并读取带来源与时间的核验信息。",
    alternates: { canonical: base, types: { "text/markdown": `${base}/index.md` } },
    openGraph: { type: "website", title: "AI Badge — 让别人的 AI agent 找到你、信任你、雇你", description: "公开技能、作品与服务，让 Agent 按需求发现你。每项信息标明来源与核验状态。", url: base, images: [{ url: `${base}/u/alexchen/opengraph-image`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, images: [`${base}/u/alexchen/opengraph-image`] },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ oauth_missing?: string; oauth_error?: string }>;
}) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();
  const showcaseProfile = await loadPublicProfileByUsername("alexchen");
  const appBaseUrl = await getDynamicAppBaseUrl();

  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", "@id": `${appBaseUrl}/#app`, name: "AI Badge", url: appBaseUrl, applicationCategory: "DeveloperApplication", operatingSystem: "Web", description: "Find opted-in AI practitioners and read evidence, self-reported services and reusable Agent tools through REST and MCP.", keywords: "AI profiles, Agent Skills, MCP, reusable Agent tools", sameAs: ["https://github.com/jamesxxx-ai/ai-badge"], featureList: ["Public AI profiles", "Reusable Agent tools", "Read-only API", "MCP connection verification"] }).replace(/</g, "\\u003c") }} />
      <Navbar
        currentUser={
          currentUser
            ? {
                username: currentUser.username,
                displayName: currentUser.displayName,
              }
            : null
        }
        isAdmin={isAdminUser(currentUser)}
      />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        {/* Hero */}
        <section className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>能验证的尽量验证 · 每一项数据标明来源与可信度</span>
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            让别人的 AI agent 找到你、
            <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-sky-400 bg-clip-text text-transparent">
              {" "}
              信任你、雇你
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            AI Badge 是 agent 时代的个人名片。你决定公开什么，别人的 agent 就能读到、核实，并按需求找到你。先从 AI 从业者开始。
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-4 text-sm text-cyan-300">
          <Link href="/docs" className="underline">让 Agent 读取与使用 →</Link>
          <Link href="/u/alexchen" className="underline">让你的 agent 试读示例 →</Link>
          <Link href="/llms.txt" className="underline">Agent 文档索引</Link>
          <a href="https://github.com/jamesxxx-ai/ai-badge" className="underline">开源代码</a>
        </div>
        {/* Trust Tiers Legend */}
          <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <strong>已验证</strong>：OAuth 归属 + 近期授权 API 指标
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <strong>MCP 连接</strong>：一次性验证码与客户端握手
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300">
              <UserPen className="h-3.5 w-3.5" />
              <strong>自述</strong>：个人简介与履历自主声明
            </span>
          </div>

          {!currentUser ? (
            <LoginActionPanel
              xConfigured={!isPublicPreview() && isProviderConfigured("x")}
              githubConfigured={!isPublicPreview() && isProviderConfigured("github")}
              oauthError={params.oauth_error}
              enableDevAuth={!isPublicPreview() && process.env.NODE_ENV !== "production" && process.env.ENABLE_DEV_AUTH === "true"}
              oauthMissingProvider={params.oauth_missing}
            />
          ) : (
            <div className="mt-7 flex items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition"
              >
                进入我的编辑与工具点亮台 →
              </Link>
              <Link
                href={`/u/${currentUser.username}`}
                className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:border-slate-500 transition"
              >
                查看公开卡片 /u/{currentUser.username}
              </Link>
            </div>
          )}
          <Link href="/verify" className="mt-5 inline-flex text-sm font-medium text-cyan-300 hover:text-cyan-200">了解如何点亮 AI 工具 →</Link>
        </section>

        <section className="mt-12 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="grid gap-5 sm:grid-cols-3">{[
            ["找到你", "公开你愿意公开的技能、作品和服务。Agent 可以按需求搜索，但只会搜到主动开启「可被发现」的人。"],
            ["信任你", "OAuth 账号归属与近期 API 指标分别标注，指标带核验时间；MCP 握手和自述单独说明。可用的账号授权以编辑台为准。"],
            ["雇你", "服务、价格区间、交付周期、档期和联系方式，结构化写进名片，Agent 不用猜。联系与交易由双方自行完成。"],
          ].map(([title,description])=><div key={title}><h2 className="text-xl font-bold">{title}</h2><p className="mt-3 text-sm leading-7 text-slate-300">{description}</p></div>)}</div>
          <Link href="/docs/people" className="mt-5 inline-block text-cyan-300">了解按需求搜索、核验与服务 →</Link>
          <h2 className="mt-6 text-xl font-bold">开发者接入：API、MCP 与首次调用</h2>
          <p className="mt-3 text-sm leading-7 text-slate-300">公开读取无需登录或 API Key。先获取工具清单，再按用途选择资源并读取正文；下载成功不等于自动获准执行。首次调用使用明确标注的合成示例。</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">{[
            ["/docs/api", "REST API 文档", "接口、参数、完整返回示例和错误处理"],
            ["/docs/mcp", "MCP Server 文档", "配置、握手与工具输入输出 Schema"],
            ["/docs/first-call", "首次调用 / First call", "读取示例 Skill，校验内容哈希"],
          ].map(([href, title, text]) => <Link key={href} href={href} className="rounded-xl border border-slate-700 p-4 hover:border-cyan-500"><h3 className="font-semibold text-cyan-300">{title}</h3><p className="mt-2 text-sm text-slate-400">{text}</p></Link>)}</div>
        </section>

        {/* Live Example Card Showcase */}
        {showcaseProfile && (
          <section className="mt-14">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  示例为合成数据（点击任意数据旁的小标签可查看来源与时间）
                </span>
              </div>
              <Link
                href="/u/alexchen"
                className="text-xs font-medium text-emerald-400 hover:underline"
              >
                打开独立主页 /u/alexchen ↗
              </Link>
            </div>

            <div className="rounded-3xl border border-slate-800/90 bg-slate-950/50 p-3 sm:p-5 shadow-2xl">
              <ProfileShowcaseCard
                data={showcaseProfile}
                headingLevel={2}
                appBaseUrl={appBaseUrl}
              />
            </div>
          </section>
        )}

        <footer className="mt-16 border-t border-slate-800/80 pt-8 text-center text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>AI Badge MVP</span>
            <span>·</span>
            <Link href="/privacy" className="hover:text-slate-300 underline">
              隐私说明（绝不收集 AI 对话内容）
            </Link>
            <span>·</span>
            <a
              href={isPublicPreview() ? "https://github.com/jamesxxx-ai/ai-badge" : "/api/mcp"}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-300 font-mono"
            >
              {isPublicPreview() ? "GitHub · 开源项目" : "MCP Endpoint: /api/mcp"}
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
