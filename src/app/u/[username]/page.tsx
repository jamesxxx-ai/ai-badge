import { profileJsonLd } from "@/lib/profile-jsonld";
import { canDiscover } from "@/lib/visibility";
import { summarizeVerification } from "@/lib/verification-summary";
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ProfilePortfolio } from "@/components/ProfilePortfolio";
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
    return { title: "Page not found — Here" };
  }

  const baseUrl = await getDynamicAppBaseUrl();
  const litCount = data.toolsWall.lights.filter(
    (t) => t.tier !== "SELF_REPORTED"
  ).length;
  const stars = data.github?.totalStars ?? 0;
  const score = data.activity.scoreBreakdown.totalScore;

  const title = `${data.user.displayName} (@${data.user.username}) — Here`;
  const evidence = summarizeVerification(data);
  const description = data.user.id === "public-demo" ? "Here synthetic example: profile, creations, services, and verification. Not a real commission or certification of ability." : `${data.user.displayName} · ${data.selfReported.specialties.join(", ") || "Public personal page"} · Verified ${evidence.verifiedCount} accounts · ${data.selfReported.currentStatus === "OPEN_TO_GIGS" ? "Self-reported availability for collaboration" : "See public services for availability"}`;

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
      siteName: "Here",
      type: "profile",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${data.user.displayName}'s Here`,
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
      <main className="wrap profile-main">
        {isOwner && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            <span>This is your public page. Hidden sections have already been removed.</span>
            <Link
              href="/dashboard"
              className="font-semibold text-emerald-300 underline hover:text-white"
            >
              Back to your editor →
            </Link>
          </div>
        )}

        <ProfilePortfolio data={data} appBaseUrl={appBaseUrl} />

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <div>
            Made with <Link href="/" className="text-slate-300 hover:underline">Here</Link> · Sources are labeled as verified, MCP-connected, or self-reported
          </div>
          <Link href="/privacy" className="hover:text-slate-300 underline">
            Privacy & data security
          </Link>
        </footer>
      </main>
    </div>
  );
}
