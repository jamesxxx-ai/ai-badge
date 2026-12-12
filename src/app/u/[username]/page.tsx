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
  const title = `${data.user.displayName} (@${data.user.username}) — Here`;
  const evidence = summarizeVerification(data);
  const description =
    data.user.id === "public-demo"
      ? "Here synthetic example: profile, creations, services, and verification. Not a real commission or certification of ability."
      : `${data.user.displayName} · ${data.selfReported.specialties.join(", ") || "Public personal page"} · Verified ${evidence.verifiedCount} accounts · ${data.selfReported.currentStatus === "OPEN_TO_GIGS" ? "Self-reported availability for collaboration" : "See public services for availability"}`;

  const ogImageUrl = `${baseUrl}/u/${encodeURIComponent(
    data.user.username
  )}/opengraph-image`;

  return {
    title,
    description,
    robots: canDiscover(data.visibility)
      ? { index: true, follow: true }
      : { index: false, follow: false },
    alternates: data.visibility.allowAgentRead
      ? {
          types: {
            "application/json": `${baseUrl}/api/v1/u/${encodeURIComponent(
              data.user.username
            )}/agent.json`,
            "text/markdown": `${baseUrl}/u/${encodeURIComponent(
              data.user.username
            )}/agent.md`,
          },
        }
      : undefined,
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
    <div className="min-h-screen pb-12">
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

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profileJsonLd(data, appBaseUrl)).replace(
            /</g,
            "\\u003c"
          ),
        }}
      />

      <main id="main" className="wrap profile-main">
        {isOwner && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c9ded0] bg-[#edf4ef] px-4 py-3 text-xs text-[#234a35]">
            <span>
              This is your public page. Hidden sections have already been removed.
            </span>
            <Link
              href="/dashboard"
              className="font-semibold text-[#1d422d] underline underline-offset-4 hover:text-[#111]"
            >
              Back to your editor →
            </Link>
          </div>
        )}

        <ProfilePortfolio data={data} appBaseUrl={appBaseUrl} />

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#ddd] pt-6 text-xs text-[#666]">
          <div>
            Made with{" "}
            <Link href="/" className="font-medium text-[#111] hover:underline">
              Here
            </Link>{" "}
            · Sources are labeled as verified, MCP-connected, or self-reported
          </div>
          <Link href="/privacy" className="underline underline-offset-4 hover:text-[#111]">
            Privacy &amp; data security
          </Link>
        </footer>
      </main>
    </div>
  );
}
