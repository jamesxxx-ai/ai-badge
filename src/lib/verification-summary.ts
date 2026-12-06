export type EvidenceStatus = "VERIFIED" | "OWNERSHIP_VERIFIED" | "STALE" | "REAUTH_REQUIRED" | "SELF_REPORTED";
export interface AccountEvidence {
  status: EvidenceStatus; method: string | null; verifiedAt: string | null;
  metricsVerifiedAt: string | null; stale: boolean; isOAuthVerified: boolean;
}
export function accountEvidence(a: { provider: string; verificationMethod?: string | null; encryptedAccessToken?: string | null; lastSyncStatus?: string; verifiedAt?: Date | null; metricsVerifiedAt?: Date | null } | undefined, now = Date.now(), freshnessDays = 7): AccountEvidence {
  const oauth = a?.verificationMethod === "OAUTH" && Boolean(a.encryptedAccessToken);
  const reauth = a?.lastSyncStatus === "REAUTH_REQUIRED";
  const stale = !a?.metricsVerifiedAt || now - a.metricsVerifiedAt.getTime() > freshnessDays * 86400000 || a.lastSyncStatus !== "OK";
  const status: EvidenceStatus = reauth ? "REAUTH_REQUIRED" : !oauth ? "SELF_REPORTED" : a?.provider === "LINKEDIN" ? "OWNERSHIP_VERIFIED" : stale ? "STALE" : "VERIFIED";
  return { status, method: a?.verificationMethod ?? null, verifiedAt: a?.verifiedAt?.toISOString() ?? null,
    metricsVerifiedAt: a?.metricsVerifiedAt?.toISOString() ?? null, stale, isOAuthVerified: oauth && !reauth };
}
export const emptyAccountEvidence = (): AccountEvidence => ({ status: "SELF_REPORTED", method: null, verifiedAt: null, metricsVerifiedAt: null, stale: true, isOAuthVerified: false });
export function summarizeVerification(p: {
  github: { verification: AccountEvidence } | null; huggingFace: { verification: AccountEvidence } | null;
  socials: { provider: string; verification: AccountEvidence }[];
  toolsWall: { lights: { tier: string }[] };
}) {
  const items = [
    ...(p.github ? [{ field: "github", ...p.github.verification }] : []),
    ...(p.huggingFace ? [{ field: "huggingFace", ...p.huggingFace.verification }] : []),
    ...p.socials.map(s => ({ field: s.provider.toLowerCase(), ...s.verification })),
  ];
  return { verifiedCount: items.filter(i => i.status === "VERIFIED" && i.method === "OAUTH").length,
    mcpConnections: p.toolsWall.lights.filter(t => ["SEMI_VERIFIED", "FULL_VERIFIED"].includes(t.tier)).length,
    items: [...items, { field: "selfReported", status: "SELF_REPORTED" as const, method: null, verifiedAt: null, metricsVerifiedAt: null, stale: false, isOAuthVerified: false }],
  };
}
