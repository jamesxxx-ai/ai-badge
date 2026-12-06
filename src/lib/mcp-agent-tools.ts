import { z } from "zod";
import { AgentReadError, readAgentCollection, readAgentContent, readAgentProfile, usernameSchema } from "./agent-reader";
export { MCP_READ_TOOL_DEFINITIONS } from "./mcp-tool-definitions";
export async function callAgentReadTool(name: string, args: unknown, base: string) {
 const schema = name === "get_tool_content" ? z.object({ username: usernameSchema, toolId: z.uuid() }).strict() : z.object({ username: usernameSchema }).strict();
 const parsed = schema.safeParse(args);
 if (!parsed.success) return { content: [{ type: "text", text: JSON.stringify({ code: "INVALID_ARGUMENT", message: "Use the exact username and tool ID from the public profile." }) }], isError: true };
 try {
  const value = name === "get_profile" ? await readAgentProfile(parsed.data.username, base)
   : name === "list_profile_tools" ? await readAgentCollection(parsed.data.username, base)
   : await readAgentContent(parsed.data.username, (parsed.data as { username: string; toolId: string }).toolId, base);
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value, isError: false };
 } catch (e) {
  const code = e instanceof AgentReadError ? e.code : "SERVICE_UNAVAILABLE";
  const message = e instanceof AgentReadError ? e.message : "Service unavailable; retry later.";
  // Error results omit structuredContent: clients validate any supplied object against the success schema.
  return { content: [{ type: "text", text: JSON.stringify({ code, message }) }], isError: true };
 }
}
