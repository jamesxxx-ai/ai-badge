import { profileJsonLd } from "@/lib/profile-jsonld";
import { canDiscover } from "@/lib/visibility";
import { summarizeVerification } from "@/lib/verification-summary";
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ProfileShowcaseCard } from "@/components/ProfileShowcaseCard";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await loadPublicProfileByUsername(username);
  if (!data) {
    return { title: "用户未找到 — AI Badge" };
  }

  const baseUrl = await getDynamicAppBaseUrl();
  const litCount = data.toolsWall.lights.filter(
    (t) => t.tier !== "SELF_REPORTED"
  ).length;
  const stars = data.github?.totalStars ?? 0;
  const score = data.activity.scoreBreakdown.totalScore;

  const title = `${data.user.displayName} (@${data.user.username}) — AI Badge`;
  const evidence = summarizeVerification(data);
  const description = data.user.id === "public-demo" ? "AI Badge 合成示例：名片、作品、服务与核验信息。不是实际委托或能力认证。" : `${data.user.displayName} · ${data.selfReported.specialties.join("、") || "公开 AI 名片"} · 已验证 ${evidence.verifiedCount} 项 · ${data.selfReported.currentStatus === "OPEN_TO_GIGS" ? "自述开放合作" : "档期请查阅公开服务"}`;

  const ogImageUrl = `${baseUrl}/u/${encodeURIComponent(
    data.user.username
  )}/opengraph-image`;

  return {
    title,
    description,
    robots: canDiscover(data.visibility) ? { index: true, follow: true } : { index: false, follow: false },
    alternates: data.visibility.allowAgentRead ? { types: { "application/json": `${baseUrl}/api/v1/u/${encodeURIComponent(data.user.username)}/agent.json`, "text/markdown": `${baseUrl}/u/${encodeURIComponent(data.user.username)}/agent.md` } } : undefined,
    openGraph: {
      title,
      description,
      url: `${baseUrl}/u/${encodeURIComponent(data.user.username)}`,
      siteName: "AI Badge",
      type: "profile",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${data.user.displayName}'s AI Badge`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function UserPublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [data, currentUser] = await Promise.all([
    loadPublicProfileByUsername(username),
    getCurrentUser(),
  ]);

  if (!data) {
    notFound();
  }

  const appBaseUrl = await getDynamicAppBaseUrl();
  const isOwner = currentUser?.id === data.user.id;

  return (
    <div className="min-h-screen">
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

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd(data, appBaseUrl)).replace(/</g, "\\u003c") }} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {isOwner && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            <span>👋 这是你的公开展示主页视角（已自动过滤你设为隐藏的模块）。</span>
            <Link
              href="/dashboard"
              className="font-semibold text-emerald-300 underline hover:text-white"
            >
              返回编辑与验证台 →
            </Link>
          </div>
        )}

        <ProfileShowcaseCard data={data} appBaseUrl={appBaseUrl} />

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <div>
            由 <Link href="/" className="text-slate-300 hover:underline">AI Badge</Link> 驱动 · 数据按「已验证 / 半验证 / 自述」透明分级
          </div>
          <Link href="/privacy" className="hover:text-slate-300 underline">
            隐私与数据安全说明
          </Link>
        </footer>
      </main>
    </div>
  );
}
