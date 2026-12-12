"use client";

import { Eye, EyeOff, Sparkles } from "lucide-react";
import { ToolIcon } from "@/components/ToolIcon";

export type CatalogTool = {
  id: string;
  slug: string;
  name: string;
  vendor: string;
  iconKey: string;
  description: string;
  supportsMcp: boolean;
};

export type ToolLight = {
  toolId: string;
  tier: string;
  isPublic: boolean;
  clientName: string | null;
  lastVerifiedAt: string | null;
  needsReview: boolean;
};

export function ToolkitSection({
  catalog,
  lightMap,
  sectionVisible,
  generatingVerification,
  onToggleSectionVis,
  onOpenVerify,
  onToolAction,
}: {
  catalog: CatalogTool[];
  lightMap: Map<string, ToolLight>;
  sectionVisible: boolean;
  generatingVerification: boolean;
  onToggleSectionVis: () => void;
  onOpenVerify: (toolId: string) => void;
  onToolAction: (
    action: "self_light" | "unlight" | "toggle_public",
    toolId: string,
    isPublic?: boolean
  ) => void;
}) {
  const connectedCount = catalog.filter((tool) => lightMap.has(tool.id)).length;

  return (
    <details id="toolkit-editor" className="dashboard-advanced scroll-mt-28">
      <summary>
        <span>Your AI toolkit</span>
        <span className="summary-meta">
          <span>
            {connectedCount}/{catalog.length} connected
          </span>
          <span className="summary-plus" aria-hidden="true">
            +
          </span>
        </span>
      </summary>

      <div className="dashboard-advanced-body space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-xs leading-5 text-[#666]">
            Select “Verify” to generate a one-time code valid for 10 minutes, then call{" "}
            <code className="rounded bg-[#f0f0f0] px-1.5 py-0.5 text-[#111]">
              ai-badge.verify
            </code>{" "}
            in your AI tool to record an MCP connection.
          </p>

          <button
            type="button"
            onClick={onToggleSectionVis}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#dcdcdc] bg-white px-3 py-1.5 text-xs font-medium text-[#333] transition hover:bg-[#f5f5f5]"
          >
            {sectionVisible ? (
              <>
                <Eye className="h-3.5 w-3.5 text-[#2d5d41]" />
                <span>Section is public</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 text-[#777]" />
                <span>Section is hidden</span>
              </>
            )}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {catalog.map((tool) => {
            const lit = lightMap.get(tool.id);
            const isVerified =
              lit?.tier === "SEMI_VERIFIED" || lit?.tier === "FULL_VERIFIED";
            const isSelf = lit?.tier === "SELF_REPORTED";

            return (
              <div
                key={tool.id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  isVerified
                    ? "border-[#c9ded0] bg-[#f4f9f6]"
                    : isSelf
                    ? "border-dashed border-[#cfcfcf] bg-[#fafafa]"
                    : "border-[#e6e6e6] bg-[#fafafa]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2e2e2] bg-white text-[#222]">
                        <ToolIcon iconKey={tool.iconKey} className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#111]">
                          {tool.name}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isVerified ? "text-[#2d5d41]" : "text-[#666]"
                          }`}
                        >
                          {isVerified
                            ? `MCP connection verified (${lit?.clientName || "client"})`
                            : isSelf
                            ? "Self-reported use"
                            : "Not connected"}
                        </div>
                      </div>
                    </div>

                    {lit && (
                      <button
                        type="button"
                        onClick={() =>
                          onToolAction("toggle_public", tool.id, !lit.isPublic)
                        }
                        title={lit.isPublic ? "Hide tool" : "Make public"}
                        aria-label={
                          lit.isPublic
                            ? `Hide ${tool.name}`
                            : `Make ${tool.name} public`
                        }
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#e2e2e2] bg-white text-[#555] hover:bg-[#f0f0f0] hover:text-[#111]"
                      >
                        {lit.isPublic ? (
                          <Eye className="h-3.5 w-3.5 text-[#2d5d41]" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-[#777]" />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="mt-2.5 text-xs leading-5 text-[#555]">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {tool.supportsMcp && (
                    <button
                      type="button"
                      disabled={generatingVerification}
                      onClick={() => onOpenVerify(tool.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#111] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#2b2b2b] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {isVerified
                          ? "Verify again to update timestamp"
                          : "Verify with MCP"}
                      </span>
                    </button>
                  )}

                  {!lit && (
                    <button
                      type="button"
                      onClick={() => onToolAction("self_light", tool.id)}
                      className="min-h-[36px] rounded-lg border border-[#dcdcdc] bg-white px-3 py-1.5 text-xs font-medium text-[#333] transition hover:bg-[#f0f0f0]"
                    >
                      Mark as used (self-reported)
                    </button>
                  )}

                  {lit && (
                    <button
                      type="button"
                      onClick={() => onToolAction("unlight", tool.id)}
                      className="min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs text-[#666] transition hover:bg-[#fdf2f2] hover:text-[#a92f39]"
                    >
                      Remove connection
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}
