import { MCP_READ_TOOL_DEFINITIONS, MCP_VERIFY_TOOL_DEFINITION } from "@/lib/mcp-tool-definitions";
import { agentReadHeaders } from "@/lib/agent-manifest";
export function GET() { return Response.json({ tools: [MCP_VERIFY_TOOL_DEFINITION, ...MCP_READ_TOOL_DEFINITIONS] }, { headers: agentReadHeaders }); }
