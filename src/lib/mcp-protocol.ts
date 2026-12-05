import crypto from "crypto";
import { signPayload, verifySignedPayload } from "./crypto";
import {
  VerificationError,
  type VerificationStore,
  verifyToolCodeViaMcp,
} from "./verification";

export interface McpSessionMetadata {
  sid: string;
  clientName: string | null;
  clientVersion: string | null;
  protocolVersion: string;
  iat: number;
}

const memorySessions = new Map<string, McpSessionMetadata>();

const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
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
  if (!headerValue) return null;
  const signed = verifySignedPayload<McpSessionMetadata>(headerValue);
  if (signed) return signed;
  return memorySessions.get(headerValue) ?? null;
}

export function createMcpSessionToken(params: {
  clientName: string | null;
  clientVersion: string | null;
  protocolVersion: string;
}): string {
  const payload: McpSessionMetadata = {
    sid: crypto.randomUUID(),
    clientName: params.clientName,
    clientVersion: params.clientVersion,
    protocolVersion: params.protocolVersion,
    iat: Date.now(),
  };
  const signed = signPayload(payload);
  memorySessions.set(signed, payload);
  memorySessions.set(payload.sid, payload);
  return signed;
}

export const MCP_VERIFY_TOOL_DEFINITION = {
  name: "verify",
  title: "Verify AI Badge Tool Usage",
  description:
    "使用一次性验证码点亮你在 AI Badge 个人主页上的 AI 工具徽章。本工具仅校验验证码并记录客户端握手名称与版本，绝不读取或收集任何对话上下文。",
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

  if (msg.method === "initialize") {
    const rawParams = (msg.params ?? {}) as {
      protocolVersion?: string;
      clientInfo?: { name?: string; version?: string };
    };
    const requestedVersion = rawParams.protocolVersion ?? "2025-11-25";
    const negotiatedVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requestedVersion)
      ? requestedVersion
      : "2025-11-25";

    const clientName = rawParams.clientInfo?.name?.trim() || null;
    const clientVersion = rawParams.clientInfo?.version?.trim() || null;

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
            version: "0.1.0",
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

    const codeArg =
      typeof rawParams.arguments?.code === "string"
        ? rawParams.arguments.code
        : "";

    // Prefer handshake clientInfo; fall back to stateless _meta.clientInfo or User-Agent
    const fallbackClient =
      rawParams._meta?.clientInfo?.name ||
      (context.userAgent ? context.userAgent.split(" ")[0] : null);

    const clientName = context.session?.clientName ?? fallbackClient ?? null;
    const clientVersion =
      context.session?.clientVersion ??
      rawParams._meta?.clientInfo?.version ??
      null;

    try {
      const result = await verifyToolCodeViaMcp(context.store, {
        rawCode: codeArg,
        clientName,
        clientVersion,
        protocolVersion: context.session?.protocolVersion ?? "stateless",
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
