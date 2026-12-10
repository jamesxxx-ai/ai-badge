"use client";
import { useState } from "react";
export function CopyShareLink({ url }: { url: string }) {
  const [message, setMessage] = useState("");
  return <span className="inline-flex flex-wrap items-center gap-2"><button type="button" className="text-cyan-300 underline" onClick={async () => {
    try { await navigator.clipboard.writeText(new URL(url, window.location.origin).href); setMessage("Link copied"); }
    catch { setMessage("Could not copy. Copy the link from your address bar."); }
  }}>Copy scorecard link</button><span role="status" className="text-xs text-slate-400">{message}</span></span>;
}
