import { catalogGuide } from "./catalog-language";
import crypto from "crypto";
import type { RateLimitOptions, RateLimitResult } from "./rate-limit";
import { sha256Hex } from "./crypto";

export const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const CODE_CHARSET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // Unambiguous alphanumeric (no 0/O/1/I)

export function generateRandomCodeString(): string {

  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += CODE_CHARSET[crypto.randomInt(CODE_CHARSET.length)];
    part2 += CODE_CHARSET[crypto.randomInt(CODE_CHARSET.length)];
  }
  return `${part1}-${part2}`;
}

export function normalizeCodeInput(raw: string): string {
  const clean = raw.trim().toUpperCase().replace(/[\s-]/g, "");
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return raw.trim().toUpperCase();
}

export function doesClientMatchTool(
  clientName: string | null | undefined,
  expectedPatterns: string[]
): boolean {
  if (!clientName || !clientName.trim()) return false;
  const normalizedClient = clientName.trim().toLowerCase();
  return expectedPatterns.some((pattern) => {
    const p = pattern.trim().toLowerCase();
    return p.length > 0 && normalizedClient === p;
  });
}

export interface StoredToolInfo {
  id: string;
  slug: string;
  name: string;
  supportsMcp: boolean;
  expectedClientPatterns: string[];
  mcpSetupGuideJson: unknown;
}

export interface StoredVerificationCode {
  id: string;
  code: string;
  userId: string;
  toolId: string;
  expiresAt: Date;
  usedAt: Date | null;
  tool: StoredToolInfo;
  user: { id: string; username: string; displayName: string };
}

export interface VerificationStore {
  rateLimit(options: RateLimitOptions): Promise<RateLimitResult>;
  recordRejectedClient(codeId: string, clientName: string | null, clientVersion: string | null): Promise<void>;
  findToolByIdOrSlug(idOrSlug: string): Promise<StoredToolInfo | null>;
  createCode(data: {
    code: string;
    userId: string;
    toolId: string;
    expiresAt: Date;
  }): Promise<{ id: string; code: string; expiresAt: Date }>;
  findCodeWithRelations(code: string): Promise<StoredVerificationCode | null>;
  consumeCodeAndLightTool(params: {
    codeId: string;
    code: string;
    userId: string;
    toolId: string;
    now: Date;
    clientName: string | null;
    clientVersion: string | null;
    protocolVersion: string | null;
    userAgent: string | null;
    ipHash: string | null;
    matchedExpectedClient: boolean;
    needsReview: boolean;
  }): Promise<{ consumed: boolean; lastVerifiedAt: Date }>;
}

export class VerificationError extends Error {
  code:
    | "CLIENT_MISMATCH"
    | "RATE_LIMITED"
    | "TOOL_NOT_FOUND"
    | "TOOL_MCP_UNSUPPORTED"
    | "INVALID_CODE"
    | "CODE_EXPIRED"
    | "CODE_ALREADY_USED";
  status: number;

  constructor(
    code: VerificationError["code"],
    message: string,
    status: number = 400
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function issueToolVerificationCode(
  store: VerificationStore,
  params: {
    userId: string;
    toolIdOrSlug: string;
    ip?: string;
    now?: Date;
    appUrl?: string;
  }
) {
  const now = params.now ?? new Date();
  const rl = await store.rateLimit({
    key: `gen-code:${params.userId}`,
    limit: 10,
    windowMs: 60_000,
    nowMs: now.getTime(),
  });
  if (!rl.allowed) {
    throw new VerificationError(
      "RATE_LIMITED",
      `Too many code requests. Retry in ${rl.retryAfterSec} seconds`,
      429
    );
  }

  const tool = await store.findToolByIdOrSlug(params.toolIdOrSlug);
  if (!tool) {
    throw new VerificationError("TOOL_NOT_FOUND", "AI tool not found", 404);
  }
  if (!tool.supportsMcp) {
    throw new VerificationError(
      "TOOL_MCP_UNSUPPORTED",
      "MCP verification is not enabled for this tool",
      400
    );
  }

  const code = generateRandomCodeString();
  const expiresAt = new Date(now.getTime() + VERIFICATION_CODE_TTL_MS);

  const created = await store.createCode({
    code,
    userId: params.userId,
    toolId: tool.id,
    expiresAt,
  });

  const baseUrl = (
    params.appUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const mcpUrl = `${baseUrl}/api/mcp`;

  return {
    id: created.id,
    code: created.code,
    expiresAt: created.expiresAt.toISOString(),
    ttlSeconds: 600,
    tool: {
      id: tool.id,
      slug: tool.slug,
      name: tool.name,
    },
    mcpUrl,
    promptInstruction: `Call the ai-badge verify tool with this code: ${created.code}`,
    setupGuide: JSON.parse(
      JSON.stringify(catalogGuide(tool.mcpSetupGuideJson ?? {})).replaceAll("{{MCP_URL}}", mcpUrl)
    ),
  };
}

export async function verifyToolCodeViaMcp(
  store: VerificationStore,
  params: {
    rawCode: string;
    clientName?: string | null;
    clientVersion?: string | null;
    protocolVersion?: string | null;
    userAgent?: string | null;
    ip?: string | null;
    now?: Date;
  }
) {
  const now = params.now ?? new Date();
  const ipKey = params.ip ? sha256Hex(params.ip).slice(0, 16) : "anon";

  const rl = await store.rateLimit({
    key: `verify-mcp:${ipKey}`,
    limit: 15,
    windowMs: 60_000,
    nowMs: now.getTime(),
  });
  if (!rl.allowed) {
    throw new VerificationError(
      "RATE_LIMITED",
      `Too many verification requests. Retry in ${rl.retryAfterSec} seconds`,
      429
    );
  }

  const normalizedCode = normalizeCodeInput(params.rawCode);
  if (!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(normalizedCode)) {
    throw new VerificationError("INVALID_CODE", "Invalid code format. Check the code and try again.", 400);
  }

  const record = await store.findCodeWithRelations(normalizedCode);
  if (!record) {
    throw new VerificationError("INVALID_CODE", "Code not found. Generate a new one.", 404);
  }

  if (record.usedAt !== null) {
    throw new VerificationError(
      "CODE_ALREADY_USED",
      "This one-time code has already been used. Generate a new one on the website.",
      409
    );
  }

  if (record.expiresAt.getTime() <= now.getTime()) {
    throw new VerificationError(
      "CODE_EXPIRED",
      "This code expired after 10 minutes. Generate a new one on the website.",
      410
    );
  }

  if (!record.tool.supportsMcp) throw new VerificationError("TOOL_MCP_UNSUPPORTED", "Verification is paused for this tool. Choose another tool.", 400);
  const clientName = params.clientName?.trim().slice(0, 128) || null;
  const clientVersion = params.clientVersion?.trim().slice(0, 64) || null;
  const matched = doesClientMatchTool(
    clientName,
    record.tool.expectedClientPatterns
  );
  if (!matched) {
    await store.recordRejectedClient(record.id, clientName, clientVersion);
    throw new VerificationError("CLIENT_MISMATCH", `Reported client “${clientName ?? "Unknown"}” does not match the selected tool “${record.tool.name}”. The code remains valid. Reconnect with the matching tool; no badge was granted.`, 409);
  }
  const needsReview = false;

  const consumeRes = await store.consumeCodeAndLightTool({
    codeId: record.id,
    code: record.code,
    userId: record.userId,
    toolId: record.toolId,
    now,
    clientName,
    clientVersion,
    protocolVersion: params.protocolVersion ?? null,
    userAgent: params.userAgent?.slice(0, 255) ?? null,
    ipHash: params.ip ? sha256Hex(params.ip) : null,
    matchedExpectedClient: matched,
    needsReview,
  });

  if (!consumeRes.consumed) {
    throw new VerificationError(
      "CODE_ALREADY_USED",
      "This code was just used. Do not submit it again.",
      409
    );
  }

  return {
    success: true,
    username: record.user.username,
    displayName: record.user.displayName,
    toolSlug: record.tool.slug,
    toolName: record.tool.name,
    tier: "SEMI_VERIFIED" as const,
    verifiedAt: consumeRes.lastVerifiedAt.toISOString(),
    clientInfo: {
      name: clientName ?? "unknown",
      version: clientVersion ?? "unknown",
    },
    matchedExpectedClient: matched,
    needsReview,
    evidence: "MCP_CLIENT_REPORTED" as const,
    message: `Verified: @${record.user.username} has connected “${record.tool.name}” through MCP. We recorded the client-reported name, version, and time; this does not certify official identity or a paid subscription.`,
  };
}
