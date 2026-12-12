"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, RotateCcw, Share2 } from "lucide-react";
import { Navbar } from "./Navbar";
import { ProfilePortfolio } from "./ProfilePortfolio";
import type { PublicProfile } from "@/lib/profile-loader";

export function BadgePlayground({ initial }: { initial: PublicProfile }) {
  const [profile, setProfile] = useState(initial);
  const [message, setMessage] = useState("");
  const [showGithub, setShowGithub] = useState(true);
  const [showHf, setShowHf] = useState(true);

  const field =
    "mt-1.5 w-full rounded-xl border border-[rgba(17,21,19,0.12)] bg-[#f6f5f1] px-3.5 py-2.5 text-sm text-[#111513] outline-none transition focus:border-[#166534] focus:bg-white focus:ring-2 focus:ring-[#10b981]/20";

  const view: PublicProfile = {
    ...profile,
    github: showGithub ? profile.github : null,
    huggingFace: showHf ? profile.huggingFace : null,
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setMessage("Preview link copied. Your edits are not included in the link.");
    } catch {
      setMessage(`Copy this link to share: ${window.location.origin}`);
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <Navbar />
      <main id="main" className="wrap studio-main">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#555] hover:text-[#111]"
        >
          <ArrowLeft size={14} />
          Back home
        </Link>

        <div className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow text-[#2d5d41]">MAKE YOURSELF AT HOME</p>
            <h1 className="mt-2 text-3xl font-medium text-[#111] sm:text-4xl">
              Make yourself at home.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[#666]">
              Edit the introduction and choose your tools to preview your page.
              Changes stay in this tab and reset on refresh.
            </p>
          </div>
          <button
            type="button"
            onClick={share}
            className="btn black"
          >
            <Share2 size={15} />
            Share preview
          </button>
        </div>

        {message && (
          <p
            role="status"
            className="mb-5 rounded-xl border border-[#c9ded0] bg-[#e5f0e9] p-3 text-sm text-[#2d5d41]"
          >
            {message}
          </p>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <aside className="space-y-5 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6 lg:sticky lg:top-24">
            <div>
              <h2 className="text-lg font-medium text-[#111]">About you</h2>
              <p className="mt-1 text-xs leading-5 text-[#666]">
                Preview edits are not uploaded or saved.
              </p>
            </div>

            <label className="block text-xs font-medium text-[#444]">
              Display name
              <input
                className={field}
                maxLength={40}
                value={profile.user.displayName}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    user: { ...profile.user, displayName: e.target.value },
                  })
                }
              />
            </label>

            <label className="block text-xs font-medium text-[#444]">
              Short bio
              <textarea
                className={field}
                rows={4}
                maxLength={300}
                value={profile.selfReported.bio || ""}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    selfReported: {
                      ...profile.selfReported,
                      bio: e.target.value,
                    },
                  })
                }
              />
            </label>

            <details className="preview-options rounded-xl border border-[#e6e6e6] bg-[#fafafa] px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-[#222]">
                <span>More options</span>
                <span aria-hidden="true">+</span>
              </summary>
              <div className="mt-4 space-y-5 border-t border-[#e6e6e6] pt-4">
                <label className="block text-xs font-medium text-[#444]">
                  Location
                  <input
                    className={field}
                    maxLength={40}
                    value={profile.selfReported.city || ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        selfReported: {
                          ...profile.selfReported,
                          city: e.target.value,
                        },
                      })
                    }
                  />
                </label>

                <label className="block text-xs font-medium text-[#444]">
                  Current status
                  <select
                    className={field}
                    value={profile.selfReported.currentStatus}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        selfReported: {
                          ...profile.selfReported,
                          currentStatus: e.target
                            .value as PublicProfile["selfReported"]["currentStatus"],
                        },
                      })
                    }
                  >
                    <option value="OPEN_TO_GIGS">Open to collaboration</option>
                    <option value="HIRING">Hiring</option>
                    <option value="JOB_SEEKING">Open to opportunities</option>
                    <option value="HIDDEN">Hidden</option>
                  </select>
                </label>

                <fieldset>
                  <legend className="mb-3 text-xs font-semibold text-[#111]">
                    Visible sections
                  </legend>
                  <div className="space-y-2.5 text-xs text-[#333]">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showGithub}
                        onChange={(e) => setShowGithub(e.target.checked)}
                        className="h-4 w-4 accent-[#111]"
                      />
                      GitHub contributions
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showHf}
                        onChange={(e) => setShowHf(e.target.checked)}
                        className="h-4 w-4 accent-[#111]"
                      />
                      Hugging Face
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={profile.toolsWall.visible}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            toolsWall: {
                              ...profile.toolsWall,
                              visible: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 accent-[#111]"
                      />
                      AI toolkit
                    </label>
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-3 text-xs font-semibold text-[#111]">
                    Choose AI tools
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {profile.toolsWall.catalog.map((tool) => {
                      const selected = profile.toolsWall.lights.some(
                        (t) => t.slug === tool.slug
                      );
                      return (
                        <button
                          type="button"
                          key={tool.slug}
                          aria-pressed={selected}
                          onClick={() =>
                            setProfile({
                              ...profile,
                              toolsWall: {
                                ...profile.toolsWall,
                                lights: selected
                                  ? profile.toolsWall.lights.filter(
                                      (t) => t.slug !== tool.slug
                                    )
                                  : [
                                      ...profile.toolsWall.lights,
                                      {
                                        id: `try-${tool.slug}`,
                                        toolId: tool.id,
                                        slug: tool.slug,
                                        name: tool.name,
                                        iconKey: tool.iconKey,
                                        officialUrl: tool.officialUrl,
                                        tier: "SELF_REPORTED",
                                        isPublic: true,
                                        firstLitAt: initial.user.createdAt,
                                        lastVerifiedAt: null,
                                        clientName: null,
                                        clientVersion: null,
                                        matchedExpectedClient: false,
                                        needsReview: false,
                                        reviewStatus: "NONE",
                                      },
                                    ],
                              },
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                            selected
                              ? "border-[#c9ded0] bg-[#e5f0e9] font-medium text-[#2d5d41]"
                              : "border-[#dcdcdc] bg-white text-[#555] hover:border-[#999] hover:text-[#111]"
                          }`}
                        >
                          {selected && <Check size={12} />}
                          {tool.name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[#666]">
                    New tool selections are self-reported. Metrics and activity
                    remain synthetic examples and do not recalculate with your
                    edits.
                  </p>
                </fieldset>
              </div>
            </details>

            <button
              type="button"
              onClick={() => {
                setProfile(initial);
                setShowGithub(true);
                setShowHf(true);
                setMessage("Reset to the example.");
              }}
              className="inline-flex items-center gap-2 text-xs text-[#666] hover:text-[#111]"
            >
              <RotateCcw size={14} />
              Reset example
            </button>
          </aside>

          <section className="min-w-0" aria-label="Your page, live">
            <div className="editor-card">
              <p className="eyebrow">LIVE PREVIEW / SYNTHETIC EXAMPLE</p>
              <h2>{view.user.displayName || "Your name"}</h2>
              <p className="body-copy whitespace-pre-wrap">
                {view.selfReported.bio || "Your story starts here."}
              </p>
              {view.selfReported.city && (
                <p className="mt-4 fine">{view.selfReported.city}</p>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                {view.toolsWall.visible &&
                  view.toolsWall.lights.map((t) => (
                    <span
                      key={t.id}
                      className="rounded-md bg-[#f1f1f1] px-3 py-1 text-xs text-[#333]"
                    >
                      {t.name}
                    </span>
                  ))}
              </div>
              <div className="mt-8">
                <Link className="btn black" href="/login">
                  Create your real page ↗
                </Link>
              </div>
            </div>
            <Link
              href="/u/alexchen"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#2d5d41] hover:underline"
            >
              Open the full shareable example
              <ArrowUpRight size={16} />
            </Link>
          </section>
        </div>

        <details className="mt-14 rounded-2xl border border-[#e2e2e2] bg-white px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-[#111]">
            <span>Full preview &amp; evidence</span>
            <span aria-hidden="true">+</span>
          </summary>
          <div className="pt-6">
            <ProfilePortfolio data={view} appBaseUrl="" />
          </div>
        </details>
      </main>
    </div>
  );
}
