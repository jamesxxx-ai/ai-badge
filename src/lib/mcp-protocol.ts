import crypto from "crypto";
import { z } from "zod";
import { signPayload, verifySignedPayload } from "./crypto";
import {
  VerificationError,
  type VerificationStore,
  verifyToolCodeViaMcp,
} from "./verification";

export interface McpSessionMetadata {
  purpose: "mcp-session";
  sid: string;
  clientName: string | null;
  clientVersion: string | null;
  protocolVersion: string;
  iat: number;
}

export const MCP_SESSION_TTL_MS = 60 * 60 * 1000;

export const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
];

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export function resolveMcpSessionHeader(
  headerValue: string | null | undefined
): McpSessionMetadata | null {
  if (!headerValue || headerValue.length > 2048) return null;
  const parsed = z.object({
    purpose: z.literal("mcp-session"), sid: z.string().uuid(),
    clientName: z.string().min(1).max(128), clientVersion: z.string().max(64),
    protocolVersion: z.enum(["2025-11-25", "2025-06-18", "2025-03-26"]),
    iat: z.number().finite(),
  }).safeParse(verifySignedPayload<unknown>(headerValue));
  if (!parsed.success) return null;
  const age = Date.now() - parsed.data.iat;
  if (age < -30_000 || age >= MCP_SESSION_TTL_MS) return null;
  return parsed.data;
}

export function createMcpSessionToken(params: {
  clientName: string | null;
  clientVersion: string | null;
  protocolVersion: string;
}): string {
  const payload: McpSessionMetadata = {
    purpose: "mcp-session",
    sid: crypto.randomUUID(),
    clientName: params.clientName,
    clientVersion: params.clientVersion,
    protocolVersion: params.protocolVersion,
    iat: Date.now(),
  };
  const signed = signPayload(payload);
  return signed;
}

export const MCP_VERIFY_TOOL_DEFINITION = {
  name: "verify",
  title: "Verify AI Badge Tool Usage",
  description:
    "使用一次性验证码点亮你在 AI Badge 个人主页上的 AI 工具徽章。只提交验证码；服务端记录握手名称、版本和验证时间。客户端名称由客户端自行上报，不能证明官方身份、付费订阅或使用时长。",
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  inputSchema: {
    type: "object",
    properties: {
      code: {
        type: "string",
        description: "AI Badge 页面生成的一次性验证码，例如 7F3K-92QX",
      },
    },
    required: ["code"],
    additionalProperties: false,
  },
};

export async function handleMcpJsonRpcMessage(
  msg: JsonRpcRequest,
  context: {
    store: VerificationStore;
    session: McpSessionMetadata | null;
    userAgent?: string | null;
    ip?: string | null;
    now?: Date;
  }
): Promise<{
  response: JsonRpcResponse | null;
  newSessionToken?: string;
}> {
  // JSON-RPC notifications (no id) return null response body (202 Accepted)
  const isNotification = msg.id === undefined;

  // Notifications never execute a write, including a tools/call without an id.
  if (isNotification) return { response: null };

  if (msg.method === "initialize") {
    const init = z.object({
      protocolVersion: z.string().min(1).max(40),
      capabilities: z.record(z.string(), z.unknown()),
      clientInfo: z.object({ name: z.string().trim().min(1).max(128), version: z.string().max(64) }),
    }).safeParse(msg.params);
    if (!init.success) return { response: { jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32602, message: "initialize requires protocolVersion, capabilities and clientInfo (name/version)" } } };
    const rawParams = init.data;
    const requestedVersion = rawParams.protocolVersion ?? "2025-11-25";
    const negotiatedVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
      ? requestedVersion
      : "2025-11-25";

    const clientName = rawParams.clientInfo?.name?.trim() || null;
    const clientVersion = rawParams.clientInfo.version.trim();

    const sessionToken = createMcpSessionToken({
      clientName,
      clientVersion,
      protocolVersion: negotiatedVersion,
    });

    return {
      newSessionToken: sessionToken,
      response: {
        jsonrpc: "2.0",
        id: msg.id ?? null,
        result: {
          protocolVersion: negotiatedVersion,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: "ai-badge",
            version: "0.2.0",
          },
          instructions:
            "Use the `verify` tool with the one-time verification code from AI Badge (e.g. 7F3K-92QX) to verify your AI tool usage.",
        },
      },
    };
  }

  if (
    msg.method === "notifications/initialized" ||
    msg.method.startsWith("notifications/")
  ) {
    return { response: null };
  }

  if (msg.method === "ping") {
    return {
      response: isNotification
        ? null
        : {
            jsonrpc: "2.0",
            id: msg.id ?? null,
            result: {},
          },
    };
  }

  if (!context.session) return { response: { jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32000, message: "Initialize an MCP session before calling tools." } } };

  if (msg.method === "tools/list") {
    return {
      response: {
        jsonrpc: "2.0",
        id: msg.id ?? null,
        result: {
          tools: [MCP_VERIFY_TOOL_DEFINITION],
        },
      },
    };
  }

  if (msg.method === "resources/list") {
    return {
      response: {
        jsonrpc: "2.0",
        id: msg.id ?? null,
        result: { resources: [] },
      },
    };
  }

  if (msg.method === "prompts/list") {
    return {
      response: {
        jsonrpc: "2.0",
        id: msg.id ?? null,
        result: { prompts: [] },
      },
    };
  }

  if (msg.method === "tools/call") {
    const rawParams = (msg.params ?? {}) as {
      name?: string;
      arguments?: Record<string, unknown>;
      _meta?: { clientInfo?: { name?: string; version?: string } };
    };

    if (rawParams.name !== "verify") {
      return {
        response: {
          jsonrpc: "2.0",
          id: msg.id ?? null,
          error: {
            code: -32602,
            message: `Unknown tool: ${String(rawParams.name)}. Available tool: verify`,
          },
        },
      };
    }

    const args = z.object({ code: z.string().min(1).max(32) }).strict().safeParse(rawParams.arguments);
    if (!args.success) return { response: { jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32602, message: "verify accepts only a code string" } } };
    const codeArg = args.data.code;
    const clientName = context.session.clientName;
    const clientVersion = context.session.clientVersion;

    try {
      const result = await verifyToolCodeViaMcp(context.store, {
        rawCode: codeArg,
        clientName,
        clientVersion,
        protocolVersion: context.session.protocolVersion,
        userAgent: context.userAgent,
        ip: context.ip,
        now: context.now,
      });

      return {
        response: {
          jsonrpc: "2.0",
          id: msg.id ?? null,
          result: {
            content: [
              {
                type: "text",
                text: result.message,
              },
            ],
            structuredContent: result,
            isError: false,
          },
        },
      };
    } catch (err) {
      const errMessage =
        err instanceof VerificationError
          ? err.message
          : "验证过程中发生服务端异常，请稍后重试";
      return {
        response: {
          jsonrpc: "2.0",
          id: msg.id ?? null,
          result: {
            content: [
              {
                type: "text",
                text: `❌ 验证失败：${errMessage}`,
              },
            ],
            structuredContent: { success: false, errorCode: err instanceof VerificationError ? err.code : "SERVER_ERROR" },
            isError: true,
          },
        },
      };
    }
  }

  if (isNotification) {
    return { response: null };
  }

  return {
    response: {
      jsonrpc: "2.0",
      id: msg.id ?? null,
      error: {
        code: -32601,
        message: `Method not found: ${msg.method}`,
      },
    },
  };
}
