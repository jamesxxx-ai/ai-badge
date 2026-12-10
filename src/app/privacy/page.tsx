import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { ShieldCheck, Lock, Trash2, EyeOff } from "lucide-react";
import { isPublicPreview } from "@/lib/deployment-mode";

export default async function PrivacyPage() {
  const currentUser = await getCurrentUser();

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

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <h1 className="text-2xl font-bold text-white">
              Privacy & data security
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            {isPublicPreview() && <strong className="mb-4 block rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200">This public preview uses synthetic data. Edits stay in the page's memory and reset on refresh; they are not submitted to a server. Sign-in, account connections, MCP verification, and profile storage are disabled here. The hosting provider may retain standard access logs. The following explains data use in the full product.</strong>}
            Here is designed around<strong>minimal permissions, no access to conversations, and control over future public access</strong>. Below is the data we collect and how it is used:
          </p>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <strong>MCP verification does not read conversations:</strong>
            When you connect Cursor, Claude, Gemini CLI, Codex, Windsurf, ChatGPT, or Cline to our remote MCP server (<code>/api/mcp</code>), the server<strong>receives only a one-time code (such as 7F3K-92QX) and the client's MCP handshake metadata: <code>clientInfo.name</code> and <code>clientInfo.version</code></strong>. The verify endpoint accepts only a code; it does not request conversations or files. Do not put prompts, code, or file content into the verification-code field. Clients report their own names, so connection badges do not certify identity, a subscription, or ability.
          </div>

          <section className="space-y-3 text-sm text-slate-300">
            <h2 className="text-base font-semibold text-white">
              Data we collect
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>MCP tool verification:</strong>A SHA-256 digest of the code (not the original code), usage time, MCP handshake <code>clientInfo</code>(client name and version), protocol version, User-Agent, and a one-way IP hash for abuse prevention (<code>SHA-256</code>; no plaintext IP is stored).
              </li>
              <li>
                <strong>Public-read rate limiting:</strong>We use a server-keyed HMAC of the request IP to retain short-lived request counts, without storing plaintext IPs. REST and MCP share a per-minute allowance. Scheduled maintenance clears expired counters. Browser-agent read requests do not include account cookies.
              </li>
              <li><strong>Discovery by need:</strong>Off by default. A public search index is created only when you enable both discovery and agent reading. Search terms are used for matching, not executed by a model or saved as your history. Others may save public information. Turning access off prevents future reads here but cannot recall external copies. noindex is not access control.</li>
              <li><strong>Services & creations:</strong>We store author-provided services, prices, delivery times, availability, public HTTPS contact links, and reusable creations. Here does not accept inquiries or payments. Static checks access only public HTTPS URLs and read bounded content or MCP tool lists; they do not execute author code.</li>
              <li><strong>Anonymous read statistics:</strong>Successful content reads use a daily HMAC based on the date, source IP, and User-Agent, deduplicated by creation and day across REST and MCP. Raw IPs are not stored. Daily records are retained for 90 days; cumulative counts are stored separately. These are not authenticated agent counts. Authors can hide statistics; deleting a creation removes its statistics. The hosting provider may retain its own access logs.</li>
              <li>
                <strong>X (OAuth 2.0):</strong>Public username, display name, avatar URL, and public follower, following, and post counts (scopes:<code>tweet.read users.read offline.access</code>）。
              </li>
              <li>
                <strong>YouTube（Google OAuth 2.0）：</strong>Read-only access through <code>youtube.readonly</code>, to read your channel's title, public subscriber count, video count, and total views.
              </li>
              <li>
                <strong>LinkedIn（OpenID Connect）：</strong>We use only official <em>Sign In with LinkedIn</em>（<code>openid profile email</code>) to verify account ownership. We do not scrape LinkedIn pages.
              </li>
              <li>
                <strong>GitHub (minimal OAuth permissions):</strong>Public read-only authorization with an empty scope. We read public repository stars, topics, contribution calendars, and PRs merged into others' public repositories. We never request private-repository permissions (<code>repo</code>）。
              </li>
              <li>
                <strong>Hugging Face（OAuth 2.0）：</strong>Through official <code>openid profile</code> identity verification, plus public model, dataset, and Spaces counts, downloads, and likes.
              </li>
              <li>
                <strong>Self-reported information:</strong>The biography, location, specialties, project links, hackathon awards, and work status you choose to provide.
              </li>
              <li>
                <strong>Agent creations:</strong>We store the name, type, description, compatible agents, URLs, template content, and instructions you submit. Visitors can copy or download public creations. Hiding an item or the whole section removes its URL and content from your public page, but cannot recall copies. If agent reading is enabled, filtered public summaries, requirements, and content links are available through JSON, Markdown, and read-only MCP. Turning it off disables those interfaces; visitors can still read the public page. Content and compatibility are author-declared, separately labeled from MCP connections.
              </li>
            </ul>
          </section>

          <section className="grid gap-4 sm:grid-cols-3 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <Lock className="h-5 w-5 text-cyan-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                AES-256-GCM token encryption
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Third-party access and refresh tokens are encrypted with server-side AES-256-GCM authenticated encryption before storage.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <EyeOff className="h-5 w-5 text-amber-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                Control visibility item by item
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Show or hide individual sections, connected accounts, and tool connections in your editor.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <Trash2 className="h-5 w-5 text-red-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                Disconnect or delete at any time
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Disconnect a platform to destroy its encrypted tokens, or permanently delete your account and its snapshots and logs from the editor.
              </p>
            </div>
          </section>

          <div className="border-t border-slate-800 pt-4 text-xs text-slate-400">
            <Link href="/" className="text-emerald-400 hover:underline">
              ← Back home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
