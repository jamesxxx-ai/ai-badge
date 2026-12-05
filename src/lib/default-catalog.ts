export interface McpSetupGuide {
  transport: "streamable-http" | "sse-bridge" | "connector-ui";
  configPath?: string;
  cliCommand?: string;
  configSnippet?: string;
  steps: string[];
  notes?: string;
}

export interface DefaultToolSeed {
  slug: string;
  name: string;
  vendor: string;
  category: string;
  iconKey: string;
  officialUrl: string;
  description: string;
  supportsMcp: boolean;
  expectedClientPatterns: string[];
  testedStatus: string;
  testedNote: string;
  sortOrder: number;
  mcpSetupGuideJson: McpSetupGuide;
}

export interface AiRepoRules {
  aiTopics: string[];
  aiKeywords: string[];
  mcpTopics: string[];
  mcpKeywords: string[];
  mcpNamePatterns: string[];
}

export const DEFAULT_AI_REPO_RULES: AiRepoRules = {
  aiTopics: [
    "ai",
    "llm",
    "llms",
    "agent",
    "agents",
    "ai-agent",
    "mcp",
    "model-context-protocol",
    "machine-learning",
    "deep-learning",
    "rag",
    "langchain",
    "openai",
    "anthropic",
    "gemini",
    "huggingface",
    "transformers",
    "genai",
    "generative-ai",
    "diffusion",
    "vllm",
    "ollama",
  ],
  aiKeywords: [
    "llm",
    "ai agent",
    "large language model",
    "gpt",
    "claude",
    "gemini",
    "model context protocol",
    "mcp server",
    "rag",
    "embedding",
    "vector",
    "fine-tuning",
    "inference",
    "prompt",
    "transformer",
    "machine learning",
  ],
  mcpTopics: [
    "mcp",
    "mcp-server",
    "model-context-protocol",
    "mcp-tools",
  ],
  mcpKeywords: [
    "mcp server",
    "model context protocol",
    "@modelcontextprotocol/sdk",
    "fastmcp",
  ],
  mcpNamePatterns: ["mcp-", "-mcp", "mcp_"],
};

export const DEFAULT_AI_TOOLS: DefaultToolSeed[] = [
  {
    slug: "cursor",
    name: "Cursor",
    vendor: "Anysphere",
    category: "AI IDE",
    iconKey: "cursor",
    officialUrl: "https://cursor.com",
    description: "AI-first 代码编辑器，原生支持远程 Streamable HTTP MCP 服务",
    supportsMcp: true,
    expectedClientPatterns: ["cursor", "cursor-vscode", "anysphere"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "原生支持 ~/.cursor/mcp.json 配置 url 连接 Streamable HTTP MCP，clientInfo.name 通常上报 cursor-vscode。",
    sortOrder: 1,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      configPath: "~/.cursor/mcp.json",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "url": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "打开 Cursor Settings -> MCP -> Add new global MCP server（或编辑 ~/.cursor/mcp.json）",
        "粘贴上方 JSON 配置并保存，确认 ai-badge 状态变为绿色绿点",
        "在 Cursor Agent 对话框粘贴下方验证指令并回车即可点亮",
      ],
    },
  },
  {
    slug: "claude",
    name: "Claude",
    vendor: "Anthropic",
    category: "AI Assistant & CLI",
    iconKey: "claude",
    officialUrl: "https://claude.ai",
    description: "涵盖 Claude Code CLI、Claude Desktop 与 Claude.ai Connectors",
    supportsMcp: true,
    expectedClientPatterns: ["claude", "claude-code", "claude-ai", "claude desktop"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Claude Code 原生支持 --transport http 直连；Claude.ai Web 支持 Custom Integrations (HTTPS)；Claude Desktop 可用 Connectors 或 mcp-remote 桥接。",
    sortOrder: 2,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      cliCommand: "claude mcp add --transport http ai-badge {{MCP_URL}}",
      configPath: "~/.claude.json 或 claude_desktop_config.json",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "type": "http",
      "url": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "Claude Code 用户直接在终端执行上方 claude mcp add 命令",
        "Claude Desktop / Web 用户可在 Settings -> Connectors 添加远程地址（Desktop 本地调试也可用 npx mcp-remote {{MCP_URL}}/sse）",
        "在 Claude 对话框发送验证指令调用 verify 工具完成点亮",
      ],
    },
  },
  {
    slug: "gemini-cli",
    name: "Gemini CLI",
    vendor: "Google",
    category: "AI CLI Agent",
    iconKey: "gemini",
    officialUrl: "https://github.com/google-gemini/gemini-cli",
    description: "Google 开源终端智能体，原生支持 Streamable HTTP (httpUrl) 远程 MCP",
    supportsMcp: true,
    expectedClientPatterns: ["gemini", "gemini-cli", "gemini-cli-mcp-client"],
    testedStatus: "VERIFIED_LIVE",
    testedNote: "本机实测通过（Gemini CLI v0.32.1），通过 httpUrl 或 gemini mcp add -t http 直连，上报 clientInfo: gemini-cli-mcp-client。",
    sortOrder: 3,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      cliCommand: "gemini mcp add --transport http ai-badge {{MCP_URL}}",
      configPath: "~/.gemini/settings.json",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "httpUrl": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "终端执行上方 gemini mcp add 命令，或在 ~/.gemini/settings.json 写入 httpUrl 配置",
        "启动 gemini 后输入验证指令（或使用 gemini -p 非交互执行）",
        "服务端收到握手信息 gemini-cli-mcp-client 后自动点亮",
      ],
    },
  },
  {
    slug: "codex",
    name: "Codex",
    vendor: "OpenAI",
    category: "AI CLI & Cloud Agent",
    iconKey: "codex",
    officialUrl: "https://github.com/openai/codex",
    description: "OpenAI 终端编码智能体，支持在 config.toml 中配置远程 HTTP MCP",
    supportsMcp: true,
    expectedClientPatterns: ["codex", "codex-cli", "openai-codex", "codex-mcp-client"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Codex CLI 支持在 ~/.codex/config.toml 中启用 rmcp / url 连接远程 Streamable HTTP MCP 服务。",
    sortOrder: 4,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      cliCommand: "codex mcp add ai-badge --url {{MCP_URL}}",
      configPath: "~/.codex/config.toml",
      configSnippet: `[mcp_servers.ai-badge]
url = "{{MCP_URL}}"`,
      steps: [
        "编辑 ~/.codex/config.toml 添加上方 [mcp_servers.ai-badge] 配置（或运行 codex mcp add）",
        "运行 codex 并在会话中粘贴验证指令调用 verify 工具",
      ],
    },
  },
  {
    slug: "windsurf",
    name: "Windsurf",
    vendor: "Codeium",
    category: "AI IDE",
    iconKey: "windsurf",
    officialUrl: "https://windsurf.com",
    description: "Cascade 智能体 IDE，通过 serverUrl 字段连接远程 HTTP MCP 服务",
    supportsMcp: true,
    expectedClientPatterns: ["windsurf", "windsurf-client", "codeium", "cascade"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "注意配置字段名为 serverUrl 而非 url，配置文件位于 ~/.codeium/windsurf/mcp_config.json。",
    sortOrder: 5,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      configPath: "~/.codeium/windsurf/mcp_config.json",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "serverUrl": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "在 Windsurf Cascade 面板点击锤子图标 -> Configure MCP 打开 mcp_config.json",
        "注意使用 serverUrl 字段填入 {{MCP_URL}} 并点击 Refresh",
        "在 Cascade 对话框发送验证指令即可点亮",
      ],
      notes: "Windsurf 要求字段名为 serverUrl，写 url 会被识别为无效配置。",
    },
  },
  {
    slug: "chatgpt",
    name: "ChatGPT",
    vendor: "OpenAI",
    category: "AI Assistant",
    iconKey: "chatgpt",
    officialUrl: "https://chatgpt.com",
    description: "通过 Developer Mode / Custom Connectors 连接远程 HTTPS MCP 服务",
    supportsMcp: true,
    expectedClientPatterns: ["chatgpt", "openai", "openai-mcp"],
    testedStatus: "REQUIRES_HTTPS",
    testedNote: "ChatGPT 云端服务器主动请求远程 MCP，因此要求公网 HTTPS 地址（本地调试需配合 Cloudflare Tunnel / ngrok），不支持直接访问 127.0.0.1。",
    sortOrder: 6,
    mcpSetupGuideJson: {
      transport: "connector-ui",
      configSnippet: `Connector URL: {{MCP_URL}}`,
      steps: [
        "确保 AI Badge 部署在公网 HTTPS 域名（本地运行可用 cloudflared tunnel 暴露端口）",
        "在 ChatGPT Settings -> Connectors -> Create Custom Connector 填入 {{MCP_URL}}",
        "新建对话并勾选该 Connector，发送验证指令调用 verify 工具",
      ],
      notes: "Plus/Pro/Team 需开启 Developer Mode 自定义 MCP Connector，且必须使用公网可访问的 HTTPS URL。",
    },
  },
  {
    slug: "cline",
    name: "Cline",
    vendor: "Cline Bot",
    category: "VS Code AI Agent",
    iconKey: "cline",
    officialUrl: "https://cline.bot",
    description: "VS Code 开源自主编程插件，支持 streamableHttp 远程 MCP 配置",
    supportsMcp: true,
    expectedClientPatterns: ["cline", "claude-dev", "roocode"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "需显式指定 \"type\": \"streamableHttp\"，否则旧版可能回退至传统 SSE 模式（本服务端同时兼容 /api/mcp 与 /api/mcp/sse）。",
    sortOrder: 7,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      configPath: "VS Code -> Cline -> MCP Servers -> Remote Servers",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "type": "streamableHttp",
      "url": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "打开 VS Code 中的 Cline 侧边栏 -> MCP Servers 图标 -> Remote Servers（或 Configure MCP Servers）",
        "填入 Server Name: ai-badge，Server URL: {{MCP_URL}}（JSON 配置确保含 type: streamableHttp）",
        "在 Cline 任务框粘贴验证指令即可完成点亮",
      ],
    },
  },
];
