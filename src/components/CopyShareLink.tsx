"use client";
import { useState } from "react";

export function CopyShareLink({ url }: { url: string }) {
  const [message, setMessage] = useState("");
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="font-medium text-[#2d5d41] underline underline-offset-4 hover:text-[#111]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              new URL(url, window.location.origin).href
            );
            setMessage("Link copied");
          } catch {
            setMessage("Could not copy. Copy the link from your address bar.");
          }
        }}
      >
        Copy scorecard link
      </button>
      <span role="status" className="text-xs text-[#666]">
        {message}
      </span>
    </span>
  );
}
