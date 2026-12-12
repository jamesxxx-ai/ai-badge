"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Copy, Loader2, RefreshCw, X } from "lucide-react";

export interface VerificationData {
  id: string;
  code: string;
  expiresAt: string;
  tool: { id: string; slug: string; name: string };
  mcpUrl: string;
  promptInstruction: string;
  setupGuide: {
    configPath?: string;
    cliCommand?: string;
    configSnippet?: string;
    steps?: string[];
    notes?: string;
  };
}

type VerificationStatus = {
  status: "pending" | "client_mismatch" | "expired" | "verified";
  clientName?: string;
  clientVersion?: string;
  usedAt?: string;
};

export async function createVerification(
  toolId: string
): Promise<VerificationData> {
  const res = await fetch("/api/me/tools/verify-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toolId }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Could not generate a code. Please try again.");
  }
  return data;
}

export function VerificationDialog({
  initial,
  username,
  onClose,
  onVerified,
}: {
  initial: VerificationData;
  username?: string;
  onClose: () => void;
  onVerified: () => void;
}) {
  const [challenge, setChallenge] = useState(initial);
  const [status, setStatus] = useState<VerificationStatus>({ status: "pending" });
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil((Date.parse(initial.expiresAt) - Date.now()) / 1000))
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const callback = useRef(onVerified);
  callback.current = onVerified;
  const confirmed = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const closed = status.status === "verified" || status.status === "expired";

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  const poll = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(
          `/api/me/tools/verify-code?id=${encodeURIComponent(challenge.id)}`,
          { cache: "no-store", signal }
        );
        if (!res.ok) {
          throw new Error(
            res.status === 401
              ? "Your session expired. Sign in again to verify."
              : "Could not check the result. Check your connection and try again."
          );
        }
        const next: VerificationStatus = await res.json();
        if (signal?.aborted) return;
        setStatus(next);
        setError("");
        if (next.status === "verified" && !confirmed.current) {
          confirmed.current = true;
          callback.current();
        }
      } catch (err) {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : "Connection failed");
        }
      }
    },
    [challenge.id]
  );

  useEffect(() => {
    if (closed) return;
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    const run = async () => {
      await poll(controller.signal);
      if (!controller.signal.aborted) timeout = setTimeout(run, 2500);
    };
    void run();
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [closed, poll]);

  useEffect(() => {
    const tick = () =>
      setSeconds(
        Math.max(
          0,
          Math.ceil((Date.parse(challenge.expiresAt) - Date.now()) / 1000)
        )
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [challenge.expiresAt]);

  const renew = async () => {
    setBusy(true);
    setError("");
    try {
      const next = await createVerification(challenge.tool.id);
      confirmed.current = false;
      setChallenge(next);
      setStatus({ status: "pending" });
      setCopied("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setError(
        "Clipboard access was denied. Select the content and copy it manually."
      );
    }
  };

  const copyBlock = (label: string, text: string) => (
    <div className="rounded-xl border border-[#e2e2e2] bg-[#f5f5f5] p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#555]">{label}</span>
        <button
          type="button"
          onClick={() => copy(label, text)}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#dcdcdc] bg-white px-2.5 py-1 text-xs font-medium text-[#222] hover:bg-[#efefef]"
        >
          {copied === label ? (
            <Check size={13} className="text-[#2d5d41]" />
          ) : (
            <Copy size={13} />
          )}{" "}
          {copied === label ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs leading-6 text-[#111]">
        {text}
      </pre>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="verify-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#dcdcdc] bg-white p-5 text-[#111] shadow-2xl outline-none sm:p-6"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Tab") {
            const nodes = dialog.current?.querySelectorAll<HTMLElement>(
              'button:not([disabled]), a[href], [tabindex="0"]'
            );
            if (!nodes?.length) return;
            const first = nodes[0],
              last = nodes[nodes.length - 1];
            if (
              e.shiftKey &&
              (document.activeElement === first ||
                document.activeElement === dialog.current)
            ) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ececec] pb-4">
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wider text-[#2d5d41]">
              VERIFY AN MCP CONNECTION
            </p>
            <h2 id="verify-title" className="text-xl font-medium text-[#111]">
              Connect {challenge.tool.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close verification dialog"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#666] hover:bg-[#f2f2f2] hover:text-[#111]"
          >
            <X size={18} />
          </button>
        </div>

        {status.status === "verified" ? (
          <div className="py-7 text-center">
            <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-[#2d5d41]" />
            <h3 className="text-xl font-medium text-[#111]">
              {challenge.tool.name} Connected
            </h3>
            <p className="mt-3 break-all text-sm text-[#333]">
              Client: {status.clientName} {status.clientVersion}
            </p>
            <p className="mt-1 text-xs text-[#666]">
              Verified:{" "}
              {status.usedAt
                ? new Date(status.usedAt).toLocaleString("en-US")
                : "Just now"}
            </p>
            <p className="mt-4 text-xs leading-6 text-[#666]">
              This records an MCP connection. The client reports its own name;
              it does not certify identity, a paid subscription, or usage
              duration.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {username && (
                <Link
                  href={`/u/${username}`}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-[#111] px-4 py-2 text-sm font-medium text-white hover:bg-[#2b2b2b]"
                >
                  View my connections
                </Link>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-[#dcdcdc] bg-white px-4 py-2 text-sm text-[#111] hover:bg-[#f5f5f5]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#666]">
                One-time code · Valid for 10 minutes
              </span>
              <span
                className={`mono font-semibold ${
                  seconds > 60 ? "text-[#2d5d41]" : "text-[#7d581c]"
                }`}
              >
                {seconds > 0
                  ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(
                      2,
                      "0"
                    )}`
                  : "Expired"}
              </span>
            </div>

            {status.status === "expired" ? (
              <div className="rounded-xl border border-[#ead9b7] bg-[#fcf8ee] p-4 text-sm text-[#7d581c]">
                This code expired or was replaced. Generate a new one.
              </div>
            ) : (
              <>
                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#111]">
                    1. In {challenge.tool.name}, connect the server
                  </h3>
                  {copyBlock("MCP server URL", challenge.mcpUrl)}
                  {challenge.setupGuide.cliCommand &&
                    copyBlock(
                      "Terminal setup command",
                      challenge.setupGuide.cliCommand
                    )}
                  {challenge.setupGuide.configSnippet && (
                    <details className="text-xs text-[#555]">
                      <summary className="cursor-pointer py-2 font-medium text-[#222]">
                        View configuration file{" "}
                        {challenge.setupGuide.configPath}
                      </summary>
                      {copyBlock(
                        "Configuration snippet",
                        challenge.setupGuide.configSnippet
                      )}
                    </details>
                  )}
                  {challenge.setupGuide.notes && (
                    <p className="text-xs leading-5 text-[#666]">
                      {challenge.setupGuide.notes}
                    </p>
                  )}
                </section>

                <section className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#111]">
                    2. Send the verification instruction to your tool
                  </h3>
                  <p className="font-mono text-2xl font-bold tracking-widest text-[#2d5d41]">
                    {challenge.code}
                  </p>
                  {copyBlock(
                    "Verification instruction",
                    challenge.promptInstruction
                  )}
                </section>

                <div
                  aria-live="polite"
                  className={`rounded-xl border p-3 text-xs leading-6 ${
                    status.status === "client_mismatch"
                      ? "border-[#ead9b7] bg-[#fcf8ee] text-[#7d581c]"
                      : "border-[#e2e2e2] bg-[#fafafa] text-[#555]"
                  }`}
                >
                  {status.status === "client_mismatch" ? (
                    `The reported client is “${
                      status.clientName || "Unknown"
                    }”, which does not match ${
                      challenge.tool.name
                    }. No connection was recorded. Retry in the correct tool; your code is still valid.`
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={14} className="shrink-0 animate-spin" />
                      Waiting for the tool call. This updates automatically…
                    </span>
                  )}
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={renew}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#dcdcdc] bg-white px-3 py-2 text-xs font-medium text-[#111] hover:bg-[#f5f5f5] disabled:opacity-50"
              >
                <RefreshCw size={13} className={busy ? "animate-spin" : ""} />
                {busy ? "Generating…" : "Generate a new code"}
              </button>
              <button
                type="button"
                onClick={() => void poll()}
                className="text-xs font-medium text-[#2d5d41] underline underline-offset-4 hover:text-[#111]"
              >
                Check result
              </button>
            </div>

            <p className="text-[11px] leading-5 text-[#666]">
              Only the code is submitted. We record client name, version,
              verification time, and anti-abuse metadata; we do not request
              conversations or files. Use the code only in the tool you want to
              verify.
            </p>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-[#efd1d4] bg-[#fdf2f2] p-3 text-xs leading-5 text-[#a92f39]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
