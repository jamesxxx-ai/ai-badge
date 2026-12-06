"use client";
import { useState } from "react";
export function CopyShareLink({ url }: { url: string }) {
  const [message, setMessage] = useState("");
  return <span className="inline-flex flex-wrap items-center gap-2"><button type="button" className="text-cyan-300 underline" onClick={async () => {
    try { await navigator.clipboard.writeText(new URL(url, window.location.origin).href); setMessage("链接已复制"); }
    catch { setMessage("复制失败，请从地址栏复制链接"); }
  }}>复制分数卡链接</button><span role="status" className="text-xs text-slate-400">{message}</span></span>;
}
