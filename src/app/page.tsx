import React from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { HereFooter } from "@/components/HereElements";
import { HereReadingPreview } from "@/components/HereReadingPreview";
import { Navbar } from "@/components/Navbar";
import { LayerComparison } from "@/components/home/LayerComparison";
import { BuilderProfilePreview } from "@/components/home/BuilderProfilePreview";
import { AgentViewCard } from "@/components/home/AgentViewCard";
import { ProofPillars } from "@/components/home/ProofPillars";
import { Trajectory } from "@/components/home/Trajectory";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { loadPublicProfileByUsername } from "@/lib/profile-loader";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { BRAND_NAME } from "@/lib/brand";
import { HOME_TITLE, HOME_DESCRIPTION, HOME_HERO, HOME_READING, HOME_CLOSING } from "@/lib/home-copy";
import "./home.css";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const base = await getDynamicAppBaseUrl();
  return {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    alternates: { canonical: base, types: { "text/markdown": base + "/index.md" } },
    openGraph: { type: "website", title: HOME_TITLE, description: HOME_DESCRIPTION, siteName: BRAND_NAME, url: base, images: [{ url: base + "/opengraph-image", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, title: HOME_TITLE, description: HOME_DESCRIPTION, images: [base + "/opengraph-image"] },
  };
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ oauth_error?: string; oauth_missing?: string }> }) {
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
            keywords: "agent-readable profile, public identity, evidence-graded reputation, personal homepage, MCP",
            sameAs: ["https://github.com/jamesxxx-ai/ai-badge"],
            featureList: ["Owner-controlled public profile", "Verified and self-reported evidence tiers", "Markdown, REST and MCP access", "Opt-in people search for agents"],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Navbar currentUser={currentUser} isAdmin={isAdminUser(currentUser)} />
      <main id="main">
        <section className="hero hero-layer">
          <svg className="orbits" viewBox="0 0 1440 600" fill="none" aria-hidden="true">
            <g stroke="currentColor" strokeWidth=".7">
              {[[670, 400], [840, 490], [1010, 580], [1180, 670]].map(([rx, ry]) => (
                <ellipse key={rx} cx="720" cy="-260" rx={rx} ry={ry} />
              ))}
            </g>
          </svg>
          <div className="hero-copy">
            <p className="eyebrow">{HOME_HERO.eyebrow}</p>
            <h1>
              {HOME_HERO.titleLines[0]}
              <br />
              {HOME_HERO.titleLines[1]}
            </h1>
            <p className="lead">{HOME_HERO.lead}</p>
            <div className="actions">
              <Link className="btn black" href={claimHref}>
                {currentUser ? HOME_HERO.primary.member : HOME_HERO.primary.guest} <span>↗</span>
              </Link>
              <Link className="btn soft" href="/docs">
                {HOME_HERO.secondary} <span>↗</span>
              </Link>
            </div>
            {example && (
              <Link className="inline-link hero-example" href="/u/alexchen">
                {HOME_HERO.example} ↗
              </Link>
            )}
            <p className="hero-proof mono">{HOME_HERO.proof}</p>
          </div>
        </section>

        <LayerComparison />

        <section className="section wrap split" id="read">
          <div>
            <p className="eyebrow">{HOME_READING.eyebrow}</p>
            <h2>
              {HOME_READING.titleLines[0]}
              <br />
              {HOME_READING.titleLines[1]}
            </h2>
            <p className="body-copy">{HOME_READING.body}</p>
            <div className="mt-8">
              <Link className="inline-link" href="/for-agents">
                {HOME_READING.link} ↗
              </Link>
            </div>
          </div>
          <div>
            <HereReadingPreview human={<BuilderProfilePreview />} agent={<AgentViewCard />} />
            <span className="stage-caption">{HOME_READING.caption}</span>
          </div>
        </section>

        <ProofPillars />
        <Trajectory />

        <section id="login" className="end-cta wrap">
          <p className="eyebrow">{HOME_CLOSING.eyebrow}</p>
          <h2>
            {HOME_CLOSING.titleLines[0]}
            <br />
            {HOME_CLOSING.titleLines[1]}
          </h2>
          <p className="end-body">{HOME_CLOSING.body}</p>
          <div className="actions">
            <Link className="btn black" href={claimHref}>
              {currentUser ? HOME_CLOSING.primary.member : HOME_CLOSING.primary.guest} <span>↗</span>
            </Link>
            <Link className="btn soft" href="/try">
              {HOME_CLOSING.secondary} <span>↗</span>
            </Link>
          </div>
          <Link className="inline-link end-link" href="/docs">
            {HOME_CLOSING.tertiary} ↗
          </Link>
        </section>
      </main>
      <HereFooter />
    </>
  );
}
