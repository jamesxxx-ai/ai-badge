/** Translate legacy built-in catalog copy at read time; preserve custom text and stored data. */
const legacyCopy: Record<string, string> = {
  "AI-first 代码编辑器，原生支持远程 Streamable HTTP MCP 服务": "AI-first code editor with native support for remote Streamable HTTP MCP servers",
  "原生支持 ~/.cursor/mcp.json 配置 url 连接 Streamable HTTP MCP，clientInfo.name 通常上报 cursor-vscode。": "Supports Streamable HTTP MCP through a url entry in ~/.cursor/mcp.json. The client name is typically cursor-vscode.",
  "打开 Cursor Settings -> MCP -> Add new global MCP server（或编辑 ~/.cursor/mcp.json）": "Open Cursor Settings → MCP → Add new global MCP server, or edit ~/.cursor/mcp.json",
  "粘贴上方 JSON 配置并保存，确认 ai-badge 状态变为绿色绿点": "Paste the JSON configuration and save. Confirm the ai-badge server is connected.",
  "在 Cursor Agent 对话框粘贴下方验证指令并回车即可点亮": "Paste the verification instruction into Cursor Agent to record the connection",
  "涵盖 Claude Code CLI、Claude Desktop 与 Claude.ai Connectors": "Includes Claude Code CLI, Claude Desktop and Claude.ai Connectors",
  "Claude Code 原生支持 --transport http 直连；Claude.ai Web 支持 Custom Integrations (HTTPS)；Claude Desktop 可用 Connectors 或 mcp-remote 桥接。": "Claude Code supports --transport http. Claude.ai supports remote HTTPS integrations. Claude Desktop can use Connectors or an mcp-remote bridge.",
  "~/.claude.json 或 claude_desktop_config.json": "~/.claude.json or claude_desktop_config.json",
  "Claude Code 用户直接在终端执行上方 claude mcp add 命令": "For Claude Code, run the claude mcp add command above in your terminal",
  "Claude Desktop / Web 用户可在 Settings -> Connectors 添加远程地址（旧客户端可用支持 Streamable HTTP 的 mcp-remote 桥接 {{MCP_URL}}）": "For Claude Desktop / Web, add the remote URL under Settings → Connectors. Older clients can use an mcp-remote bridge supporting Streamable HTTP at {{MCP_URL}}.",
  "在 Claude 对话框发送验证指令调用 verify 工具完成点亮": "Send the verification instruction in Claude to call verify",
  "Google 开源终端智能体，原生支持 Streamable HTTP (httpUrl) 远程 MCP": "Google’s open-source terminal agent, with native remote Streamable HTTP MCP support (httpUrl)",
  "此版本尚未实测 Gemini CLI；提供 httpUrl 接入配置供验证。": "Gemini CLI has not been tested for this release. An httpUrl configuration is provided for verification.",
  "终端执行上方 gemini mcp add 命令，或在 ~/.gemini/settings.json 写入 httpUrl 配置": "Run the gemini mcp add command above, or add httpUrl to ~/.gemini/settings.json",
  "启动 gemini 后输入验证指令（或使用 gemini -p 非交互执行）": "Start gemini and send the verification instruction, or use gemini -p",
  "服务端收到握手信息 gemini-cli-mcp-client 后自动点亮": "A matching gemini-cli-mcp-client handshake and successful verify call record the connection",
  "OpenAI 终端编码智能体，支持在 config.toml 中配置远程 HTTP MCP": "OpenAI’s terminal coding agent, with remote HTTP MCP configuration in config.toml",
  "2026-12-06 本机 Codex CLI 0.171.0-alpha.13.2 实测通过握手、verify 调用、页面自动点亮和持久化。": "Tested locally on 2026-12-06 with Codex CLI 0.171.0-alpha.13.2: handshake, verify call, automatic page update, and persistence.",
  "编辑 ~/.codex/config.toml 添加上方 [mcp_servers.ai-badge] 配置（或运行 codex mcp add）": "Add the [mcp_servers.ai-badge] configuration to ~/.codex/config.toml, or run codex mcp add",
  "运行 codex 并在会话中粘贴验证指令调用 verify 工具": "Start codex and paste the verification instruction to call verify",
  "Cascade 智能体 IDE，通过 serverUrl 字段连接远程 HTTP MCP 服务": "Cascade agent IDE, connecting to remote HTTP MCP through serverUrl",
  "注意配置字段名为 serverUrl 而非 url，配置文件位于 ~/.codeium/windsurf/mcp_config.json。": "Use serverUrl, not url, in ~/.codeium/windsurf/mcp_config.json.",
  "在 Windsurf Cascade 面板点击锤子图标 -> Configure MCP 打开 mcp_config.json": "In Windsurf Cascade, open the tools icon → Configure MCP to edit mcp_config.json",
  "注意使用 serverUrl 字段填入 {{MCP_URL}} 并点击 Refresh": "Set serverUrl to {{MCP_URL}} and select Refresh",
  "在 Cascade 对话框发送验证指令即可点亮": "Send the verification instruction in Cascade to record the connection",
  "Windsurf 要求字段名为 serverUrl，写 url 会被识别为无效配置。": "Windsurf expects serverUrl; a url field may be rejected as invalid configuration.",
  "通过 Developer Mode / Custom Connectors 连接远程 HTTPS MCP 服务": "Connects to remote HTTPS MCP through Developer Mode / Custom Connectors",
  "ChatGPT 云端服务器主动请求远程 MCP，因此要求公网 HTTPS 地址（本地调试需配合 Cloudflare Tunnel / ngrok），不支持直接访问 127.0.0.1。": "ChatGPT connects from the cloud and needs a public HTTPS URL. Local development needs a tunnel; 127.0.0.1 is not reachable directly.",
  "确保 AI Badge 部署在公网 HTTPS 域名（本地运行可用 cloudflared tunnel 暴露端口）": "Deploy Here at a public HTTPS URL, or expose a local port through a tunnel for testing",
  "在 ChatGPT Settings -> Connectors -> Create Custom Connector 填入 {{MCP_URL}}": "In ChatGPT's custom connector settings, enter {{MCP_URL}}",
  "新建对话并勾选该 Connector，发送验证指令调用 verify 工具": "Enable the connector in a conversation and send the verification instruction to call verify",
  "需要客户端支持自定义远程 MCP，使用公网 HTTPS 地址；入口与可用性以当前账号设置为准。": "Requires custom remote MCP support and a public HTTPS URL. Availability depends on your current account settings.",
  "VS Code 开源自主编程插件，支持 streamableHttp 远程 MCP 配置": "Open-source autonomous coding extension for VS Code with streamableHttp remote MCP configuration",
  "需显式指定 \"type\": \"streamableHttp\"，否则旧版可能回退至传统 SSE 模式（本服务仅提供 /api/mcp Streamable HTTP）。": "Set \"type\": \"streamableHttp\" explicitly. Older versions may otherwise fall back to SSE; this server provides Streamable HTTP at /api/mcp.",
  "打开 VS Code 中的 Cline 侧边栏 -> MCP Servers 图标 -> Remote Servers（或 Configure MCP Servers）": "In Cline's VS Code sidebar, open MCP Servers → Remote Servers, or Configure MCP Servers",
  "填入 Server Name: ai-badge，Server URL: {{MCP_URL}}（JSON 配置确保含 type: streamableHttp）": "Set the server name to ai-badge and URL to {{MCP_URL}}. JSON configuration must include type: streamableHttp.",
  "在 Cline 任务框粘贴验证指令即可完成点亮": "Paste the verification instruction into Cline to record the connection"
};
export function catalogText(value: string): string { return legacyCopy[value] ?? value; }
export function catalogGuide(value: unknown): unknown {
 if (typeof value === "string") return catalogText(value);
 if (Array.isArray(value)) return value.map(catalogGuide);
 if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,catalogGuide(v)]));
 return value;
}
