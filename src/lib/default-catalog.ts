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
    description: "AI-first code editor with native support for remote Streamable HTTP MCP servers",
    supportsMcp: true,
    expectedClientPatterns: ["cursor", "cursor-vscode", "anysphere"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Supports Streamable HTTP MCP through a url entry in ~/.cursor/mcp.json. The client name is typically cursor-vscode.",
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
        "Open Cursor Settings → MCP → Add new global MCP server, or edit ~/.cursor/mcp.json",
        "Paste the JSON configuration and save. Confirm the ai-badge server is connected.",
        "Paste the verification instruction into Cursor Agent to record the connection",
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
    description: "Includes Claude Code CLI, Claude Desktop and Claude.ai Connectors",
    supportsMcp: true,
    expectedClientPatterns: ["claude", "claude-code", "claude-ai", "claude desktop"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Claude Code supports --transport http. Claude.ai supports remote HTTPS integrations. Claude Desktop can use Connectors or an mcp-remote bridge.",
    sortOrder: 2,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      cliCommand: "claude mcp add --transport http ai-badge {{MCP_URL}}",
      configPath: "~/.claude.json or claude_desktop_config.json",
      configSnippet: `{
  "mcpServers": {
    "ai-badge": {
      "type": "http",
      "url": "{{MCP_URL}}"
    }
  }
}`,
      steps: [
        "For Claude Code, run the claude mcp add command above in your terminal",
        "For Claude Desktop / Web, add the remote URL under Settings → Connectors. Older clients can use an mcp-remote bridge supporting Streamable HTTP at {{MCP_URL}}.",
        "Send the verification instruction in Claude to call verify",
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
    description: "Google’s open-source terminal agent, with native remote Streamable HTTP MCP support (httpUrl)",
    supportsMcp: true,
    expectedClientPatterns: ["gemini", "gemini-cli", "gemini-cli-mcp-client"],
    testedStatus: "GUIDE_ONLY",
    testedNote: "Gemini CLI has not been tested for this release. An httpUrl configuration is provided for verification.",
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
        "Run the gemini mcp add command above, or add httpUrl to ~/.gemini/settings.json",
        "Start gemini and send the verification instruction, or use gemini -p",
        "A matching gemini-cli-mcp-client handshake and successful verify call record the connection",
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
    description: "OpenAI’s terminal coding agent, with remote HTTP MCP configuration in config.toml",
    supportsMcp: true,
    expectedClientPatterns: ["codex", "codex-cli", "openai-codex", "codex-mcp-client"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Tested locally on 2026-12-06 with Codex CLI 0.171.0-alpha.13.2: handshake, verify call, automatic page update, and persistence.",
    sortOrder: 4,
    mcpSetupGuideJson: {
      transport: "streamable-http",
      cliCommand: "codex mcp add ai-badge --url {{MCP_URL}}",
      configPath: "~/.codex/config.toml",
      configSnippet: `[mcp_servers.ai-badge]
url = "{{MCP_URL}}"`,
      steps: [
        "Add the [mcp_servers.ai-badge] configuration to ~/.codex/config.toml, or run codex mcp add",
        "Start codex and paste the verification instruction to call verify",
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
    description: "Cascade agent IDE, connecting to remote HTTP MCP through serverUrl",
    supportsMcp: true,
    expectedClientPatterns: ["windsurf", "windsurf-client", "codeium", "cascade"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Use serverUrl, not url, in ~/.codeium/windsurf/mcp_config.json.",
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
        "In Windsurf Cascade, open the tools icon → Configure MCP to edit mcp_config.json",
        "Set serverUrl to {{MCP_URL}} and select Refresh",
        "Send the verification instruction in Cascade to record the connection",
      ],
      notes: "Windsurf expects serverUrl; a url field may be rejected as invalid configuration.",
    },
  },
  {
    slug: "chatgpt",
    name: "ChatGPT",
    vendor: "OpenAI",
    category: "AI Assistant",
    iconKey: "chatgpt",
    officialUrl: "https://chatgpt.com",
    description: "Connects to remote HTTPS MCP through Developer Mode / Custom Connectors",
    supportsMcp: true,
    expectedClientPatterns: ["chatgpt", "openai", "openai-mcp"],
    testedStatus: "REQUIRES_HTTPS",
    testedNote: "ChatGPT connects from the cloud and needs a public HTTPS URL. Local development needs a tunnel; 127.0.0.1 is not reachable directly.",
    sortOrder: 6,
    mcpSetupGuideJson: {
      transport: "connector-ui",
      configSnippet: `Connector URL: {{MCP_URL}}`,
      steps: [
        "Deploy Here at a public HTTPS URL, or expose a local port through a tunnel for testing",
        "In ChatGPT's custom connector settings, enter {{MCP_URL}}",
        "Enable the connector in a conversation and send the verification instruction to call verify",
      ],
      notes: "Requires custom remote MCP support and a public HTTPS URL. Availability depends on your current account settings.",
    },
  },
  {
    slug: "cline",
    name: "Cline",
    vendor: "Cline Bot",
    category: "VS Code AI Agent",
    iconKey: "cline",
    officialUrl: "https://cline.bot",
    description: "Open-source autonomous coding extension for VS Code with streamableHttp remote MCP configuration",
    supportsMcp: true,
    expectedClientPatterns: ["cline", "claude-dev", "roocode"],
    testedStatus: "SUPPORTED_HTTP",
    testedNote: "Set \"type\": \"streamableHttp\" explicitly. Older versions may otherwise fall back to SSE; this server provides Streamable HTTP at /api/mcp.",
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
        "In Cline's VS Code sidebar, open MCP Servers → Remote Servers, or Configure MCP Servers",
        "Set the server name to ai-badge and URL to {{MCP_URL}}. JSON configuration must include type: streamableHttp.",
        "Paste the verification instruction into Cline to record the connection",
      ],
    },
  },
];
