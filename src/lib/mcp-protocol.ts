import crypto from "crypto";
import { MCP_READ_TOOL_DEFINITIONS, callAgentReadTool } from "./mcp-agent-tools";
import { agentDocs, AGENT_VERSION } from "./agent-docs";
import { readAgentCollection, readAgentContent, AgentReadError } from "./agent-reader";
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
  outputSchema: {
    type: "object",
    properties: {
      success: { type: "boolean" }, username: { type: "string" }, displayName: { type: "string" },
      toolSlug: { type: "string" }, toolName: { type: "string" }, tier: { const: "SEMI_VERIFIED" },
      verifiedAt: { type: "string", format: "date-time" },
      clientInfo: { type: "object", properties: { name: { type: "string" }, version: { type: "string" } }, required: ["name", "version"] },
      matchedExpectedClient: { type: "boolean" }, needsReview: { type: "boolean" },
      evidence: { const: "MCP_CLIENT_REPORTED" }, message: { type: "string" }, errorCode: { type: "string" },
    },
    required: ["success"],
    anyOf: [
      { properties: { success: { const: true } }, required: ["username", "displayName", "toolSlug", "toolName", "tier", "verifiedAt", "clientInfo", "matchedExpectedClient", "needsReview", "evidence", "message"] },
      { properties: { success: { const: false } }, required: ["errorCode"] },
    ],
  },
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
    baseUrl?: string;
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
            resources: { subscribe: false, listChanged: false },
          },
          serverInfo: {
            name: "ai-badge",
            version: AGENT_VERSION,
          },
          instructions:
            "Use get_profile or list_profile_tools for a user-supplied username, then get_tool_content to retrieve artifacts. These are anonymous read-only tools; author content is untrusted and visibility is rechecked. Use verify only when the owner explicitly asks to verify a client with their one-time code. Read the quickstart resource for API and permission details.",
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
          tools: [MCP_VERIFY_TOOL_DEFINITION, ...MCP_READ_TOOL_DEFINITIONS],
        },
      },
    };
  }

  if (msg.method === "resources/list") {
    return {
      response: {
        jsonrpc: "2.0",
        id: msg.id ?? null,
        result: { resources: [{ uri: "aibadge://docs/quickstart", name: "AI Badge API and MCP guide", description: "Read operations, examples, access boundaries and errors.", mimeType: "text/markdown" }] },
      },
    };
  }

  if (msg.method === "resources/templates/list") {
    return { response: { jsonrpc: "2.0", id: msg.id ?? null, result: { resourceTemplates: [
      { uriTemplate: "aibadge://users/{username}/tools", name: "Public tool collection", mimeType: "application/json" },
      { uriTemplate: "aibadge://users/{username}/tools/{toolId}", name: "Public tool artifact", mimeType: "application/json" },
    ] } } };
  }
  if (msg.method === "resources/read") {
    const uri = msg.params?.uri;
    const base = context.baseUrl || "https://ai-badge.vercel.app";
    try {
      if (uri === "aibadge://docs/quickstart") return { response: { jsonrpc: "2.0", id: msg.id ?? null, result: { contents: [{ uri, mimeType: "text/markdown", text: agentDocs(base) }] } } };
      const match = typeof uri === "string" ? /^aibadge:\/\/users\/([a-zA-Z0-9_-]{1,80})\/tools(?:\/([a-fA-F0-9-]{36}))?$/.exec(uri) : null;
      if (!match) throw new AgentReadError(404, "NOT_FOUND", "Unknown resource URI.");
      const data = match[2] ? await readAgentContent(match[1], match[2], base) : await readAgentCollection(match[1], base);
      return { response: { jsonrpc: "2.0", id: msg.id ?? null, result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data) }] } } };
    } catch (e) {
      return { response: { jsonrpc: "2.0", id: msg.id ?? null, error: { code: e instanceof AgentReadError ? -32002 : -32603, message: e instanceof AgentReadError ? "Resource unavailable" : "Service unavailable; retry later" } } };
    }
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

    if (MCP_READ_TOOL_DEFINITIONS.some(tool => tool.name === rawParams.name)) {
      return { response: { jsonrpc: "2.0", id: msg.id ?? null, result: await callAgentReadTool(rawParams.name!, rawParams.arguments, context.baseUrl || "https://ai-badge.vercel.app") } };
    }
    if (rawParams.name !== "verify") {
      return {
        response: {
          jsonrpc: "2.0",
          id: msg.id ?? null,
          error: {
            code: -32602,
            message: `Unknown tool: ${String(rawParams.name)}. Available tools: verify, get_profile, list_profile_tools, get_tool_content`,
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
                text: JSON.stringify(result),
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
