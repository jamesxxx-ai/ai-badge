# MCP 连接验证发布记录

日期：2026-12-06。项目：jamesxxx-ai/ai-badge。

## 已实现

- `/verify` 工具选择与连接指南、一次性验证码、倒计时、复制、错配提示、过期重新生成、自动查询结果和独立主页入口。编辑台复用同一验证弹窗。
- Streamable HTTP 只接受单条有界 JSON-RPC 请求。先握手再调用，签名会话有用途约束及 1 小时有效期；校验 Origin、Content-Type、Accept 和协议版本。无会话、伪造会话、批量请求和携带额外参数的 verify 不会点亮。
- 验证码 10 分钟有效、原码不入库、新码替换旧码。错配不消费验证码、不点亮。数据库事务保证一次消费、一次点亮及活动计数；限流共享数据库。
- GitHub 和 X 可作为主登录身份；通过不可变平台 ID 识别用户，处理昵称冲突，禁止按用户名提权。GitHub 请求空 scope 的公开只读资料，并使用 PKCE；PKCE verifier 与账号绑定信息只放加密 HttpOnly cookie。
- 生产强制随机签名及令牌加密密钥，开发登录关闭，cron 未配置密钥时拒绝访问。最后一个登录账号不可解绑。
- 资料输入校验与原子保存；隐藏工具不进入公开列表、分数或活动明细；隐藏分数不序列化公式明细。OG 图使用首字母，不抓取任意用户头像 URL。
- 生产使用版本化 migration，种子仅创建工具与识别规则，不创建演示账号。演示 `/u/alexchen` 始终为明确标注的合成示例。

## 实测证据

1. `npm test`：41 个测试通过（协议输入、会话签名/过期、通知不写入、验证码、OAuth state、账号写入与 CSRF 等）。
2. `npm run vercel-build`：生产构建通过，包含 `/verify`。
3. `npm run test:mcp:server` 创建独立本地数据库，成功应用 `20261206030000_initial`；`npm run test:mcp:integration` 通过 8 项 MCP + 4 项账号/隐私集成检查。
4. 已安装 Codex CLI `0.171.0-alpha.13.2` 在 **2026-12-06T02:51:20.268Z** 真实调用 `verify`，上报 `codex-mcp-client`，为本机测试账号 `mcp-browser-test` 点亮 Codex，`matchedExpectedClient=true`、`needsReview=false`。
5. 浏览器观察到弹窗自动切换成功结果，公开 `/u/mcp-browser-test` 显示客户端及时间。390px 移动端检查没有横向溢出；复制内容与验证码指令一致。

SDK 集成测试明确模拟 clientInfo，仅用于协议与业务验证，不充当其他品牌客户端的真机实测。本地数据库使用 PGlite，不推定云端 PostgreSQL 的并发/部署表现；上线后仍需公网验收。

## 上线所需配置

- 独立持久 PostgreSQL：`DATABASE_URL` 应使用直接 PostgreSQL 连接串；此新项目为空库。已有数据库应先备份并基线化迁移，不能盲目套用 initial migration。
- `APP_SECRET`、`TOKEN_ENCRYPTION_KEY`：分别生成至少 32 字节随机值，仅存入 Vercel 服务端环境变量。
- `NEXT_PUBLIC_APP_URL=https://ai-badge.vercel.app`。
- GitHub OAuth App 的 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`。精确回调为 `https://ai-badge.vercel.app/api/auth/oauth/github/callback`，不启用通配符或设备流程，保留令牌过期。
- `PUBLIC_PREVIEW` 不设或设为 false；生产不启用 `ENABLE_DEV_AUTH`。若需定时刷新，再配置 `CRON_SECRET`。
- Preview 环境与 Production 分离：不要把生产数据库/凭据复制给所有预览分支。

首次 Prisma Postgres 集成要求接受 Vercel Marketplace 附加条款及 Prisma 条款，并会向 Prisma 分享 Vercel ID、邮箱和使用数据；创建前需要确认。GitHub OAuth 应用资料已准备，注册与生产密钥接入仍待确认。当前公开生产站点仍为原来的无数据库体验版。

## 还未验收的部分

- 真实生产 GitHub OAuth 授权、Vercel PostgreSQL、跨实例会话及公网 MCP 点亮，待资源配置后实测。
- Cursor、Claude、Gemini CLI、Windsurf、ChatGPT、Cline 的当前版本实际接入。
- X、Google、LinkedIn、Hugging Face OAuth 仍需各自开发者凭据及平台验收。登录后公开贡献统计由编辑台手动刷新，登录流程不等待统计接口。
- GitHub 访问令牌过期后的自动刷新未在本次范围实现；需要重新授权更新平台快照。站内 MCP 操作使用独立登录会话。
- MCP clientInfo 可由客户端伪报，不能证明官方身份、付费订阅、使用时长或能力。当前仅将握手与一次性验证码调用作为有限证据。

## 复现本地检查

```bash
npm ci
npm test
# 终端 1：启动一个全新的隔离测试环境
npm run test:mcp:server
# 终端 2：运行一次完整检查
npm run test:mcp:integration
```

检查脚本只允许本机 `127.0.0.1`，运行配置与测试数据库在被 git 忽略的 `.data/`，不包含生产凭据。每次完整检查使用新环境，避免旧记录影响断言。
