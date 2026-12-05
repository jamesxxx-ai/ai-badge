# Vercel 公开体验版

直接将此仓库导入 Vercel，保留 Next.js 默认配置即可部署；未设置 `DATABASE_URL` 时自动启用公开体验模式，不需要数据库或 OAuth 密钥。也可设置 `PUBLIC_PREVIEW=true` 强制保持体验模式。

- `/`：产品首页与合成示例。
- `/u/alexchen`：可分享的完整示例名片与 OG 图片。
- `/try`：在当前页面试填昵称、简介、城市，选择工具和展示模块。输入不上传、不保存，刷新后重置；分享按钮复制网站首页，不包含试填内容。
- 所有示例数字与验证状态都显式标记为合成数据。真实账号绑定、MCP 验证、管理及数据写入 API 在体验模式下不可用。
- `/dashboard` 在体验模式跳转到 `/try`；未知用户返回 404。

部署分享体验版时不要复制 `.env.example` 中的本地数据库地址，也不要启用 `ENABLE_DEV_AUTH`。开发登录在生产环境始终禁用。

本地复现：`npm ci` → `npm test` → `npm run vercel-build` → `npm start`。上线后检查首页、示例、体验页、手机布局及 `/u/alexchen/opengraph-image`。

要开放真实注册与验证，需要另外配置持久 PostgreSQL、随机生产密钥和平台 OAuth 应用，并完成真实账号验收。下面保留原项目的完整功能配置说明。

---

# AI Badge — 给 AI 从业者和重度用户的可验证个人展示墙 (MVP)

**AI Badge** 是一个面向 AI 工程师、研究者与重度用户的公开个人展示墙。每张公开卡片（`/u/用户名`）集中对外展示三件事：

1. **用过哪些 AI 工具**（AI 工具点亮墙：支持远程 MCP 一次性验证码握手半验证、自述灰色轮廓，并预留二期官方授权全亮）
2. **在 AI 领域做了哪些贡献**（GitHub 开源星数、外部合并 PR、AI 相关项目、发布的 MCP 服务、Hugging Face 模型/数据集/Spaces）
3. **有多活跃**（融合 GitHub 贡献 + 工具 MCP 验证 + Hugging Face 发布的综合热力图、连续活跃天数、近 30 天活跃天数及完全透明的 AI 活跃度分数公式）

> **核心原则**：能验证的尽量验证。每一项数据旁边均带有可点击的溯源角标，严格区分 **「已验证」**（官方 OAuth / 公开 API 直连）、**「半验证」**（远程 MCP 验证码握手）、**「自述」**（自主填写），点击即可查看数据来源、校验方式与最近更新时间。

---

## 一、一条命令本地启动

本项目内置基于 **PGlite** 的零依赖本地 PostgreSQL 16/17 协议服务（自动监听 `127.0.0.1:5433` 并持久化至 `.data/pgdata`），**无需预先安装 Docker 或本地 PostgreSQL 守护进程**，一条命令即可完整跑通：

```bash
npm run quickstart
```

> 若已完成过 `npm install`，后续日常启动也可直接执行 `npm run dev`。

该命令会自动完成以下全部工作：
1. 检查并安装依赖（若无 `node_modules`）与生成 Prisma Client；
2. 若根目录不存在 `.env`，自动生成带随机安全密钥（AES-256-GCM 令牌加密密钥与会话签名密钥）的 `.env`；
3. 启动内置本地 PostgreSQL 服务并执行 `prisma db push` 创建全部数据表；
4. 写入 7 款初始可配置 AI 工具清单、AI/MCP 仓库识别规则与示例用户卡片（`@alexchen`）；
5. 启动 Next.js 服务：[http://localhost:3000](http://localhost:3000)。

### 常用命令一览

| 命令 | 说明 |
| :--- | :--- |
| `npm run quickstart` | 一键初始化环境、内置 PostgreSQL、建表灌数并启动本地服务 |
| `npm run share` | 一键启动生产构建并生成公网免密码 HTTPS 分享链接（Cloudflare Quick Tunnel） |
| `npm run dev` | 启动内置 PostgreSQL + Next.js 开发服务器 (`http://localhost:3000`) |
| `npm test` | 运行 Vitest 自动化测试（验证码生成/过期/防重放/限流、MCP 握手、活跃度公式、令牌加密） |
| `npm run build` | 执行 Prisma 类型生成与 Next.js 生产构建（适配 Vercel 部署） |

---

## 二、核心页面与路由导航

- **首页**：`http://localhost:3000` — 一句话价值主张、三级可信度说明、X OAuth 登录入口（含本地免密钥快捷登录通道）及完整可交互示例卡片
- **编辑与验证台**：`http://localhost:3000/dashboard` — 工具 MCP 实时扫码/指令点亮、五大平台绑定/解绑/公开控制、自述履历编辑、一键删号清除全部数据
- **公开个人主页**：`http://localhost:3000/u/alexchen`（或 `/u/你的用户名`） — 公开卡片、透明公式面板、综合/仅 GitHub 热力图切换、一键分享到 X
- **动态 Open Graph 分享大图**：`http://localhost:3000/u/alexchen/opengraph-image` — 动态生成的 `1200×630` PNG 预览卡片（含头像、星数、点亮工具、活跃度分数与缩略热力图）
- **隐私与安全说明页**：`http://localhost:3000/privacy` — 明确承诺零对话内容收集、AES-256-GCM 令牌加密与最小权限清单
- **运营管理后台**：`http://localhost:3000/admin` — 用户与点亮统计、MCP `clientInfo` 不一致的「待复核」队列审批、工具清单增删启停、AI 仓库与 MCP 服务识别规则在线配置

---

## 三、环境变量说明（`.env`）

| 变量名 | 必填 | 说明 |
| :--- | :--- | :--- |
| `DATABASE_URL` | 是 | PostgreSQL 连接串。本地默认 `postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable`；Vercel 生产环境填入 Neon / Vercel Postgres / Supabase 地址 |
| `USE_EMBEDDED_POSTGRES` | 否 | 本地开发设为 `"true"` 自动拉起内置 PGlite；生产环境设为 `"false"` |
| `NEXT_PUBLIC_APP_URL` | 是 | 站点公网或本地根地址（如 `http://localhost:3000` 或 `https://aibadge.your.domain`），用于拼接 OAuth 回调、MCP 地址与 OG 图片链接 |
| `APP_SECRET` | 是 | 至少 32 字节随机字符串，用于 OAuth PKCE State 与无状态 MCP Session 签名 |
| `TOKEN_ENCRYPTION_KEY` | 是 | 64 位十六进制（32 字节）密钥，用于所有第三方平台 OAuth Token 的 **AES-256-GCM** 落库加密 |
| `ENABLE_DEV_AUTH` | 否 | 本地开发设为 `"true"` 开启免 OAuth 快捷体验登录及公开 GitHub/HF 用户名直连同步；生产环境请设为 `"false"` |
| `ADMIN_USERNAMES` | 否 | 逗号分隔的后台管理员用户名列表，默认 `"alexchen,admin"` |
| `X_CLIENT_ID` / `X_CLIENT_SECRET` | 生产必填 | X (Twitter) OAuth 2.0 客户端凭证 |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | 按需 | Google OAuth 2.0 凭证（用于读取本人 YouTube 频道统计） |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | 按需 | LinkedIn OpenID Connect 凭证 |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | 按需 | GitHub OAuth App 凭证（最小权限 `read:user`） |
| `GITHUB_PUBLIC_TOKEN` | 可选 | 可选只读 GitHub PAT，用于在未绑定个人 OAuth 时提升公共 GraphQL API 限额 |
| `HF_CLIENT_ID` / `HF_CLIENT_SECRET` | 按需 | Hugging Face OAuth App 凭证 |
| `CRON_SECRET` | 生产推荐 | Vercel Cron 每日定时刷新 `/api/cron/refresh` 的 Bearer 鉴权密钥 |

---

## 四、五大平台开发者应用配置步骤

假设你的应用根地址为 `<BASE_URL>`（本地为 `http://localhost:3000`，线上为 `https://你的域名`）：

### 1. X (Twitter) — 主登录与验证社交指标
1. 打开 [X Developer Portal](https://developer.x.com/en/portal/dashboard)，创建 Project 与 App。
2. 进入 **User authentication settings** -> 点击 **Set up**：
   - **App permissions**：选择 `Read`（仅读最小权限）。
   - **Type of App**：选择 `Web App, Automated App or Bot`（启用 OAuth 2.0 PKCE）。
   - **Callback URI / Redirect URL**：填入 `<BASE_URL>/api/auth/oauth/x/callback`。
   - **Website URL**：填入 `<BASE_URL>`。
3. 保存后复制 **OAuth 2.0 Client ID** 与 **Client Secret** 填入 `X_CLIENT_ID` 和 `X_CLIENT_SECRET`（系统请求最小权限：`tweet.read users.read offline.access`）。

### 2. Google / YouTube — 频道订阅与播放量验证
1. 打开 [Google Cloud Console](https://console.cloud.google.com/)，创建项目并在 **APIs & Services -> Library** 中启用 **YouTube Data API v3**。
2. 在 **OAuth consent screen** 配置应用信息，添加只读权限范围 `https://www.googleapis.com/auth/youtube.readonly`。
3. 在 **Credentials -> Create Credentials -> OAuth client ID** 选择 `Web application`：
   - **Authorized redirect URIs**：填入 `<BASE_URL>/api/auth/oauth/youtube/callback`。
4. 将生成的 Client ID 和 Secret 填入 `GOOGLE_CLIENT_ID` 和 `GOOGLE_CLIENT_SECRET`。

### 3. LinkedIn — 官方账号归属证明（零抓取合规）
1. 打开 [LinkedIn Developers](https://www.linkedin.com/developers/apps)，点击 **Create app**。
2. 在 **Products** 标签页下申请开通 **Sign In with LinkedIn using OpenID Connect**（即时自动获批）。
3. 在 **Auth** 标签页 -> **OAuth 2.0 settings -> Authorized redirect URLs for your app** 中添加：
   - `<BASE_URL>/api/auth/oauth/linkedin/callback`
4. 将 Client ID 与 Primary Client Secret 填入 `LINKEDIN_CLIENT_ID` 和 `LINKEDIN_CLIENT_SECRET`。
   > 合规说明：严格遵循 LinkedIn 用户协议，仅调用官方 `/v2/userinfo` 验证账号归属，绝不抓取任何 LinkedIn 网页。

### 4. GitHub — 开源仓库、AI/MCP 项目与贡献热力图
1. 打开 [GitHub Developer Settings -> OAuth Apps](https://github.com/settings/developers)，点击 **New OAuth App**。
2. 填写：
   - **Homepage URL**：`<BASE_URL>`
   - **Authorization callback URL**：`<BASE_URL>/api/auth/oauth/github/callback`
3. 将 Client ID 与生成的 Client Secret 填入 `GITHUB_CLIENT_ID` 和 `GITHUB_CLIENT_SECRET`（系统仅申请 `read:user` 最小公开只读权限，不申请 `repo` 私有代码权限）。

### 5. Hugging Face — 模型、数据集与 Spaces 验证
1. 打开 [Hugging Face Settings -> Connected Apps](https://huggingface.co/settings/connected-applications)，点击 **Create a new OAuth App**。
2. 勾选权限 `openid` 和 `profile`，设置 **Redirect URL** 为：
   - `<BASE_URL>/api/auth/oauth/huggingface/callback`
3. 将 Client ID 和 Secret 填入 `HF_CLIENT_ID` 和 `HF_CLIENT_SECRET`。

---

## 五、远程 MCP 服务地址与各 AI 工具实测结果及接入步骤

### 远程 MCP 服务端点
- **标准 Streamable HTTP 端点（推荐，符合最新 MCP 规范 `2025-11-25` 及无状态调用）**：
  ```text
  http://localhost:3000/api/mcp
  ```
  （线上部署后为 `https://<你的域名>/api/mcp`）
- **传统 HTTP+SSE 兼容端点（供旧版客户端或 `mcp-remote` 桥接使用）**：
  ```text
  http://localhost:3000/api/mcp/sse
  ```
- **暴露工具**：`verify(code: string)` — 仅校验 10 分钟一次性验证码并记录握手阶段客户端上报的 `clientInfo.name` 与 `clientInfo.version`，**不读取或收集任何对话内容**。

### 各 AI 工具外部远程 MCP 连接支持度与实测汇总

| 工具 | 外部远程 HTTP MCP 支持情况 | 协议 / 配置键差异 | 握手上报 `clientInfo.name` | 实测结论与注意事项 |
| :--- | :--- | :--- | :--- | :--- |
| **Gemini CLI** | ✅ 原生支持直连 | `~/.gemini/settings.json` 使用 **`"httpUrl"`**（或 `gemini mcp add --transport http`） | `gemini-cli-mcp-client` | **本机真机实测通过**（v0.32.1）：`gemini mcp list` 显示 `✓ ai-badge - Connected`，调用 `verify` 成功点亮且无需复核 |
| **Cursor** | ✅ 原生支持直连 | `~/.cursor/mcp.json` 使用 **`"url"`** | `cursor-vscode` | Streamable HTTP 协议实测通过；同样支持通过 `mcporter` 外部调用（触发不一致「待复核」流转实测通过） |
| **Claude (Claude Code / Desktop / Web)** | ✅ 支持（CLI 直连 / Web Connectors / Desktop 桥接） | Claude Code：`claude mcp add --transport http`；Desktop 旧版可用 `npx mcp-remote` | `claude-code` / `claude-ai` / `Claude Desktop` | Streamable HTTP 握手与 `verify` 调用实测通过；Claude.ai Web 端要求公网 HTTPS 地址 |
| **Cline** | ✅ 原生支持直连 | 必须显式指定 **`"type": "streamableHttp"`** + `"url"` | `cline` | 同时实测通过 Streamable HTTP (`/api/mcp`) 与传统 SSE (`/api/mcp/sse`) 双通道 |
| **Codex CLI** | ✅ 支持直连 | `~/.codex/config.toml` 中 `[mcp_servers.ai-badge]` 配置 `url = "..."` | `codex-cli` / `codex-mcp-client` | 支持 Streamable HTTP 远程工具发现与调用 |
| **Windsurf** | ✅ 原生支持直连 | `~/.codeium/windsurf/mcp_config.json` 必须写 **`"serverUrl"`**（写 `url` 无效） | `windsurf-client` | 配置键名与其他工具不同，已在页面弹窗内置专属片段提示 |
| **ChatGPT** | ⚠️ 仅支持公网 HTTPS | Settings -> Connectors -> Custom MCP Connector | `chatgpt` / `openai-mcp` | 由 OpenAI 云端发起请求，**无法直连本地 `http://localhost:3000`**；本地验证需配合 Cloudflare Tunnel / ngrok 暴露 HTTPS URL |

### 各工具具体接入步骤

#### 1. Cursor
编辑 `~/.cursor/mcp.json`（或 Cursor Settings -> MCP -> Add new global MCP server）：
```json
{
  "mcpServers": {
    "ai-badge": {
      "url": "http://localhost:3000/api/mcp"
    }
  }
}
```
在 Cursor Agent 对话框发送：`请调用 ai-badge 的 verify 工具，验证码是 XXXX-XXXX`。

#### 2. Claude Code / Claude Desktop
- **Claude Code CLI**：
  ```bash
  claude mcp add --transport http ai-badge http://localhost:3000/api/mcp
  ```
- **Claude Desktop**（若使用本地 HTTP 调试，可通过 `mcp-remote` 桥接）：
  ```json
  {
    "mcpServers": {
      "ai-badge": {
        "command": "npx",
        "args": ["-y", "mcp-remote", "http://localhost:3000/api/mcp/sse", "--allow-http"]
      }
    }
  }
  ```

#### 3. Gemini CLI
```bash
gemini mcp add --transport http -s user ai-badge http://localhost:3000/api/mcp
```
或写入 `~/.gemini/settings.json`：
```json
{
  "mcpServers": {
    "ai-badge": {
      "httpUrl": "http://localhost:3000/api/mcp"
    }
  }
}
```

#### 4. Codex CLI
编辑 `~/.codex/config.toml`：
```toml
[mcp_servers.ai-badge]
url = "http://localhost:3000/api/mcp"
```

#### 5. Windsurf
编辑 `~/.codeium/windsurf/mcp_config.json`（注意字段名为 `serverUrl`）：
```json
{
  "mcpServers": {
    "ai-badge": {
      "serverUrl": "http://localhost:3000/api/mcp"
    }
  }
}
```

#### 6. Cline (VS Code)
在 Cline MCP Remote Servers JSON 配置中添加：
```json
{
  "mcpServers": {
    "ai-badge": {
      "type": "streamableHttp",
      "url": "http://localhost:3000/api/mcp"
    }
  }
}
```

#### 7. ChatGPT (Plus / Pro / Team Developer Mode)
1. 将本项目部署至 Vercel（获得 `https://...` 地址）或本地执行 `cloudflared tunnel --url http://localhost:3000`。
2. 在 ChatGPT **Settings -> Connectors -> Create** 填入 `https://<你的公网域名>/api/mcp`。
3. 在对话中启用该 Connector 并粘贴页面生成的验证指令。

---

## 六、统计口径与透明活跃度公式

1. **GitHub 贡献过的开源项目数口径**：
   - OAuth / GraphQL 模式下：优先取 GitHub GraphQL `user.repositoriesContributedTo(includeUserRepositories: false, contributionTypes: [COMMIT, PULL_REQUEST, REPOSITORY])`，并与 `is:pr is:merged is:public author:<login> -user:<login>` 检索到的外部仓库集合去重取并集。
   - 免令牌公共 REST 模式下：取已合并外部公开 PR 涉及的仓库与近期公开贡献事件涉及的外部仓库并集，并在页面「口径」浮层明确标注。
2. **AI 活跃度分数公式（0–100 分，公开透明无黑盒）**：
   - **AI 工具探索（上限 25 分）**：`min(25, 已验证/半验证工具数 × 5 + min(5, 自述工具数 × 1))`
   - **GitHub 开源与 AI 贡献（上限 35 分）**：`min(15, AI项目数 × 3 + 发布的MCP服务数 × 4) + min(20, floor(4 × log10(总星数 + 1)) + min(10, 外部合并PR数 × 2))`
   - **Hugging Face 生态（上限 15 分）**：`min(15, (Models + Datasets + Spaces) × 3 + floor(2 × log10(总下载量 + 总点赞数 + 1)))`
   - **近期持续活跃度（上限 25 分）**：`round(min(15, 近30天活跃天数 × 0.6) + min(10, 当前连续活跃天数 × 0.7))`
