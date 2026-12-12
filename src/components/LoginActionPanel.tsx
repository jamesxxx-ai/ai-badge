"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Terminal, ArrowRight, AlertCircle } from "lucide-react";

export function LoginActionPanel({
  xConfigured,
  githubConfigured,
  oauthError,
  enableDevAuth,
  oauthMissingProvider,
}: {
  xConfigured: boolean;
  githubConfigured: boolean;
  oauthError?: string;
  enableDevAuth: boolean;
  oauthMissingProvider?: string | null;
}) {
  const router = useRouter();
  const [devUsername, setDevUsername] = useState("alexchen");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/dev-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: devUsername }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Sign-in failed");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setErr("Network request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login" className="mx-auto mt-7 max-w-xl space-y-4">
      {oauthError && (
        <p
          role="alert"
          className="rounded-xl border border-[#ead9b7] bg-[#fcf8ee] p-3 text-xs leading-6 text-[#7d581c]"
        >
          Sign-in was not completed, or your session expired. Please try again.
        </p>
      )}
      {oauthMissingProvider && (
        <div className="flex items-center gap-2 rounded-xl border border-[#ead9b7] bg-[#fcf8ee] px-4 py-2.5 text-left text-xs text-[#7d581c]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Currently unavailable:{" "}
            <strong className="uppercase">{oauthMissingProvider}</strong>{" "}
            sign-in. Choose another option or explore the example.
          </span>
        </div>
      )}

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        {githubConfigured ? (
          <a
            href="/api/auth/oauth/github/start"
            className="btn black inline-flex min-h-12 w-full items-center justify-center gap-3 px-6 py-3 text-sm font-medium sm:w-auto"
          >
            Create your page with GitHub
            <ArrowRight className="h-4 w-4" />
          </a>
        ) : xConfigured ? (
          <a
            href="/api/auth/oauth/x/start"
            className="btn black inline-flex min-h-12 w-full items-center justify-center px-6 py-3 text-sm font-medium sm:w-auto"
          >
            Create your page with X →
          </a>
        ) : (
          <Link
            href="/try"
            className="btn black inline-flex min-h-12 w-full items-center justify-center gap-3 px-6 py-3 text-sm font-medium sm:w-auto"
          >
            Try creating a page
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
        <Link
          href="/u/alexchen"
          className="btn soft w-full sm:w-auto"
        >
          Explore the full example
        </Link>
      </div>

      {!xConfigured && !githubConfigured && !enableDevAuth && (
        <p className="text-xs leading-6 text-[#666]">
          This is a synthetic preview. You can try editing a page, but changes
          are not saved.
          <br />
          Real account connections and MCP verification are unavailable in this
          environment.
        </p>
      )}
      {githubConfigured && (
        <p className="text-xs leading-6 text-[#666]">
          Only public GitHub profile access is requested. No private
          repositories or email permissions.
        </p>
      )}
      {(githubConfigured || xConfigured) && (
        <div className="flex flex-wrap justify-center gap-5 text-xs text-[#666]">
          <Link
            href="/try"
            className="py-2 underline underline-offset-4 hover:text-[#111]"
          >
            Try without signing in
          </Link>
          {githubConfigured && xConfigured && (
            <a
              href="/api/auth/oauth/x/start"
              className="py-2 underline underline-offset-4 hover:text-[#111]"
            >
              Sign in with X
            </a>
          )}
        </div>
      )}

      {enableDevAuth && (
        <form
          onSubmit={handleDevLogin}
          className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 text-left shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)]"
        >
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#2d5d41]">
            <Terminal className="h-3.5 w-3.5" />
            <span>Local development sign-in (ENABLE_DEV_AUTH=true)</span>
          </div>
          <p className="mb-3 text-xs text-[#666]">
            Enter a username to open the editor and test MCP verification,
            GitHub connections, and the admin interface locally.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              aria-label="Local development username"
              value={devUsername}
              onChange={(e) => setDevUsername(e.target.value)}
              placeholder="Enter a username, e.g. alexchen"
              className="flex-1 rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-3.5 py-2 text-sm text-[#111] placeholder-[#888] focus:border-[#111] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn black !min-h-[40px] !px-4 !py-2 !text-xs disabled:opacity-50"
            >
              <span>{loading ? "Signing in…" : "Open editor"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {err && <p className="mt-2 text-xs text-[#a92f39]">{err}</p>}
        </form>
      )}
    </div>
  );
}
