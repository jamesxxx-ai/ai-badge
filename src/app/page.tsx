import React from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { HereFooter } from "@/components/HereElements";
import { HereReadingPreview } from "@/components/HereReadingPreview";
import { Navbar } from "@/components/Navbar";
import {
  ScrollProgressBar,
  SpotlightCard,
} from "@/components/MotionPrimitives";
import { LiveHandshakeStage } from "@/components/home/LiveHandshakeStage";
import { LayerComparison } from "@/components/home/LayerComparison";
import { BuilderProfilePreview } from "@/components/home/BuilderProfilePreview";
import { AgentViewCard } from "@/components/home/AgentViewCard";
import { ProofPillars } from "@/components/home/ProofPillars";
import { Trajectory } from "@/components/home/Trajectory";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { BRAND_NAME } from "@/lib/brand";
import {
  HOME_TITLE,
  HOME_DESCRIPTION,
  HOME_SHARE_IMAGE,
  HOME_READING,
  HOME_CLOSING,
} from "@/lib/home-copy";
import "./home.css";
import "./kinetic.css";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const base = await getDynamicAppBaseUrl();
  const share = {
    title: "Here — Your homepage for the agent era",
    description: "Share your work, skills and availability with people and their AI agents.",
  };
  const { path, alt, width, height, type } = HOME_SHARE_IMAGE;
  const image = { url: base + path, alt };
  return {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    alternates: {
      canonical: base,
      types: { "text/markdown": base + "/index.md" },
    },
    openGraph: {
      type: "website",
      ...share,
      siteName: BRAND_NAME,
      url: base,
      images: [{ ...image, width, height, type }],
    },
    twitter: {
      card: "summary_large_image" as const,
      ...share,
      images: [image],
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ oauth_error?: string; oauth_missing?: string }>;
}) {
  const query = await searchParams;
  if (query.oauth_error || query.oauth_missing) {
    const q = new URLSearchParams();
    if (query.oauth_error) q.set("oauth_error", query.oauth_error);
    if (query.oauth_missing) q.set("oauth_missing", query.oauth_missing);
    redirect("/login?" + q.toString());
  }

  const currentUser = await getCurrentUser();
  const example = await loadPublicProfileByUsername("alexchen");
  const base = await getDynamicAppBaseUrl();
  const claimHref = currentUser ? "/dashboard" : "/login";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "@id": base + "/#app",
            name: BRAND_NAME,
            alternateName: "AI Badge",
            url: base,
            applicationCategory: "SocialNetworkingApplication",
            operatingSystem: "Web",
            description: HOME_DESCRIPTION,
            keywords:
              "agent-readable profile, public identity, evidence-graded reputation, personal homepage, MCP",
            sameAs: ["https://github.com/jamesxxx-ai/ai-badge"],
            featureList: [
              "Owner-controlled public profile",
              "Verified and self-reported evidence tiers",
              "Markdown, REST and MCP access",
              "Opt-in people search for agents",
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <ScrollProgressBar />
      <Navbar currentUser={currentUser} isAdmin={isAdminUser(currentUser)} />
      <main id="main">
        <LiveHandshakeStage
          claimHref={claimHref}
          member={Boolean(currentUser)}
          hasDemo={Boolean(example)}
        />

        <HereReadingPreview
          eyebrow={HOME_READING.eyebrow}
          titleLines={HOME_READING.titleLines}
          body={HOME_READING.body}
          linkLabel={HOME_READING.link}
          caption={HOME_READING.caption}
          human={<BuilderProfilePreview />}
          agent={<AgentViewCard />}
        />

        <LayerComparison />
        <ProofPillars />
        <Trajectory />

        <section id="login" className="end-cta wrap">
          <SpotlightCard variant="dark" className="closing-banner">
            <img
              src="/images/creative/obsidian-prism.jpg"
              alt=""
              aria-hidden="true"
              className="obsidian-art-bg"
            />
            <div className="obsidian-art-scrim" aria-hidden="true" />
            <p className="eyebrow">{HOME_CLOSING.eyebrow}</p>
            <h2>
              {HOME_CLOSING.titleLines[0]}
              <br />
              <em className="hero-serif-accent">
                {HOME_CLOSING.titleLines[1]}
              </em>
            </h2>
            <p className="end-body">{HOME_CLOSING.body}</p>
            <div className="actions">
              <Link className="closing-btn-primary" href={claimHref}>
                {currentUser
                  ? HOME_CLOSING.primary.member
                  : HOME_CLOSING.primary.guest}{" "}
                <span aria-hidden="true">↗</span>
              </Link>
              <Link className="closing-btn-secondary" href="/try">
                {HOME_CLOSING.secondary} <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <Link className="inline-link end-link" href="/docs">
              {HOME_CLOSING.tertiary} ↗
            </Link>
          </SpotlightCard>
        </section>
      </main>
      <HereFooter />
    </>
  );
}
