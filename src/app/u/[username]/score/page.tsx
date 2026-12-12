import { CopyShareLink } from "@/components/CopyShareLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { HereFooter } from "@/components/HereElements";
import { loadScoreProfile } from "@/lib/search-index";
import { computeDiscoverability } from "@/lib/discoverability";
import { getDynamicAppBaseUrl } from "@/lib/request-origin";
import { summarizeVerification } from "@/lib/verification-summary";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params,
    p = await loadScoreProfile(username);
  if (!p)
    return {
      title: "Scorecard unavailable — Here",
      robots: { index: false, follow: false },
    };
  const base = await getDynamicAppBaseUrl(),
    url = `${base}/u/${encodeURIComponent(username)}/score`;
  return {
    title: `${p.user.displayName} · Agent discoverability — Here`,
    description:
      "A measure of voluntarily public information, not professional ability or reputation.",
    alternates: { canonical: url },
    openGraph: {
      url,
      images: [{ url: `${url}/opengraph-image`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" as const },
  };
}

export default async function Score({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params,
    p = await loadScoreProfile(username);
  if (!p) notFound();
  const score = computeDiscoverability(p),
    verification = summarizeVerification(p),
    base = await getDynamicAppBaseUrl();
  return (
    <>
      <Navbar />
      <main id="main" className="mx-auto max-w-3xl space-y-6 px-5 py-12 sm:py-16">
        <div className="rounded-2xl border border-[#e2e2e2] bg-white p-6 sm:p-8 space-y-5">
          <p className="eyebrow">AGENT DISCOVERABILITY</p>
          <h1 className="text-3xl font-medium text-[#111]">
            {p.user.displayName} · Agent discoverability
          </h1>
          {p.user.id === "public-demo" && (
            <p className="rounded-xl border border-[#ead9b7] bg-[#fcf8ee] px-3.5 py-2.5 text-xs text-[#7d581c]">
              Synthetic example, not a real person&apos;s score.
            </p>
          )}
          <p className="text-5xl font-medium tracking-tight text-[#2d5d41]">
            {score.score}
            <span className="text-xl font-normal text-[#666]"> / 100</span>
          </p>
          <p className="text-sm text-[#333]">
            Verified {verification.verifiedCount} accounts · MCP connections:{" "}
            {verification.mcpConnections} items
          </p>
          <p className="text-sm leading-7 text-[#666]">
            {score.note} Calculated from current public fields, separately from
            AI activity and Ora&apos;s website score. Disabling discovery, agent
            reading, or score sharing makes this page unavailable. We cannot
            recall previews already cached by external platforms.
          </p>

          <div className="space-y-4 border-t border-[#ececec] pt-5">
            {score.breakdown.map((d) => (
              <section key={d.dimension}>
                <div className="flex items-center justify-between text-sm">
                  <h2 className="text-sm font-medium text-[#111]">
                    {d.dimension}
                  </h2>
                  <span className="mono text-xs text-[#666]">
                    {d.score}/{d.max}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={d.dimension}
                  aria-valuenow={d.score}
                  aria-valuemin={0}
                  aria-valuemax={d.max}
                  className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e6e6e6]"
                >
                  <div
                    className="h-full rounded-full bg-[#2d5d41]"
                    style={{ width: `${(100 * d.score) / d.max}%` }}
                  />
                </div>
              </section>
            ))}
          </div>

          <div className="pt-2">
            <CopyShareLink
              url={`${base}/u/${encodeURIComponent(username)}/score`}
            />
          </div>
        </div>

        <section className="rounded-2xl border border-[#e2e2e2] bg-white p-6">
          <h2 className="text-lg font-medium text-[#111]">
            Optional next steps
          </h2>
          <p className="my-2 text-xs text-[#666]">
            Share only what you want to. A perfect score is not the goal.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#333]">
            {score.nextSteps.map((s) => (
              <li key={s.action}>
                {s.action}: +{s.points}
              </li>
            ))}
          </ul>
        </section>

        <nav className="flex flex-wrap gap-5 text-xs font-medium text-[#2d5d41]">
          <Link href={`/u/${username}`} className="underline underline-offset-4 hover:text-[#111]">
            View profile
          </Link>
          <Link href="/docs/people" className="underline underline-offset-4 hover:text-[#111]">
            View the formula &amp; search rules
          </Link>
          <a
            href={`https://twitter.com/intent/tweet?${new URLSearchParams({
              text:
                p.user.id === "public-demo"
                  ? "Here synthetic example · Agent discoverability"
                  : "My Here · Agent discoverability",
              url: `${base}/u/${username}/score`,
            })}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-[#111]"
          >
            Share on X
          </a>
          <Link href="/#login" className="underline underline-offset-4 hover:text-[#111]">
            Create my page
          </Link>
        </nav>
      </main>
      <HereFooter />
    </>
  );
}
