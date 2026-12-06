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
      `生成验证码过于频繁，请在 ${rl.retryAfterSec} 秒后重试`,
      429
    );
  }

  const tool = await store.findToolByIdOrSlug(params.toolIdOrSlug);
  if (!tool) {
    throw new VerificationError("TOOL_NOT_FOUND", "未找到对应的 AI 工具", 404);
  }
  if (!tool.supportsMcp) {
    throw new VerificationError(
      "TOOL_MCP_UNSUPPORTED",
      "该工具当前未开启 MCP 验证支持",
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
    promptInstruction: `请调用 ai-badge 的 verify 工具，验证码是 ${created.code}`,
    setupGuide: JSON.parse(
      JSON.stringify(tool.mcpSetupGuideJson ?? {}).replaceAll("{{MCP_URL}}", mcpUrl)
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
      `验证请求过于频繁，请在 ${rl.retryAfterSec} 秒后重试`,
      429
    );
  }

  const normalizedCode = normalizeCodeInput(params.rawCode);
  if (!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(normalizedCode)) {
    throw new VerificationError("INVALID_CODE", "验证码格式无效，请检查后重试", 400);
  }

  const record = await store.findCodeWithRelations(normalizedCode);
  if (!record) {
    throw new VerificationError("INVALID_CODE", "验证码不存在，请重新生成", 404);
  }

  if (record.usedAt !== null) {
    throw new VerificationError(
      "CODE_ALREADY_USED",
      "该验证码已被使用过（一次性有效），请在网页端重新生成",
      409
    );
  }

  if (record.expiresAt.getTime() <= now.getTime()) {
    throw new VerificationError(
      "CODE_EXPIRED",
      "验证码已过期（有效期 10 分钟），请在网页端重新生成",
      410
    );
  }

  if (!record.tool.supportsMcp) throw new VerificationError("TOOL_MCP_UNSUPPORTED", "该工具已暂停验证，请重新选择。", 400);
  const clientName = params.clientName?.trim().slice(0, 128) || null;
  const clientVersion = params.clientVersion?.trim().slice(0, 64) || null;
  const matched = doesClientMatchTool(
    clientName,
    record.tool.expectedClientPatterns
  );
  if (!matched) {
    await store.recordRejectedClient(record.id, clientName, clientVersion);
    throw new VerificationError("CLIENT_MISMATCH", `当前客户端「${clientName ?? "未知"}」与所选工具「${record.tool.name}」不匹配。验证码仍有效，请使用对应工具重新连接；未点亮徽章。`, 409);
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
      "该验证码刚刚已被使用，请勿重复提交",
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
    message: `验证成功：已为 @${record.user.username} 点亮「${record.tool.name}」MCP 连接徽章。记录了客户端上报的名称、版本和验证时间；不代表官方身份或付费订阅认证。`,
  };
}
