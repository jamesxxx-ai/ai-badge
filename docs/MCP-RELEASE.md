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
6. **生产部署**：PR #1 已按用户明确授权合并，生产代码提交 `a690a5f3389c0bfe08a4bc829bb0b5a1976fbcef`。Vercel 部署 `5Lq84GrpfncU9efUsym7afT6ti3z` 为 Ready，正式域名为 `https://ai-badge.vercel.app`。构建日志显示 initial migration 成功应用，种子未创建合成账号，编译与类型检查通过。
7. **生产 OAuth**：GitHub 授权页确认 Public data only；授权后回到 `/verify?connected=github`，创建持久用户 `jamesxxx-ai`，可生成一次性验证码。
8. **公网真实 MCP**：已安装 Codex CLI `0.171.0-alpha.13.2` 于 **2026-12-06 13:50:28（Asia/Shanghai）** 调用正式 `/api/mcp` 的 `verify` 成功，客户端为 `codex-mcp-client`，`matchedExpectedClient=true`、`needsReview=false`。页面自动显示成功，公开名片显示真实 Codex 徽章；此结果仅代表该客户端和版本的实测。
9. **公网验收**：11 项 HTTP/分享检查通过，包括匿名访问 `/verify` 和真实个人主页、PNG OG 图、未登录账号与验证码接口返回 401、开发登录返回 403、未授权 cron 返回 401、旧 SSE 返回 410、非法 Origin 与缺失握手被拒绝。浏览器的复制链接按钮显示「已复制」。脱敏记录见 `docs/evidence/production-mcp-2026-12-06.json`。

SDK 集成测试明确模拟 clientInfo，仅用于协议与业务验证，不充当其他品牌客户端的真机实测。本地数据库使用 PGlite；云端 PostgreSQL 的迁移、生产 OAuth 和公网 Codex 单次验证已另行实测，不据此推定负载或故障切换表现。

## 上线所需配置

- 独立持久 PostgreSQL：`DATABASE_URL` 应使用直接 PostgreSQL 连接串；此新项目为空库。已有数据库应先备份并基线化迁移，不能盲目套用 initial migration。
- `APP_SECRET`、`TOKEN_ENCRYPTION_KEY`：分别生成至少 32 字节随机值，仅存入 Vercel 服务端环境变量。
- `NEXT_PUBLIC_APP_URL=https://ai-badge.vercel.app`。
- GitHub OAuth App 的 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`。精确回调为 `https://ai-badge.vercel.app/api/auth/oauth/github/callback`，不启用通配符或设备流程，保留令牌过期。
- `PUBLIC_PREVIEW` 不设或设为 false；生产不启用 `ENABLE_DEV_AUTH`。若需定时刷新，再配置 `CRON_SECRET`。
- Preview 环境与 Production 分离：不要把生产数据库/凭据复制给所有预览分支。

2026-12-06：用户确认首次授权后，已创建 `ai-badge-production` Prisma Postgres 免费数据库（Washington / iad1；界面显示每月 100K operations、总计 2GB storage），仅连接 Vercel `ai-badge` 的 Production 环境。GitHub OAuth App `AI Badge` 已注册，精确回调已设置，未启用通配符或设备流程。

`APP_SECRET`、`TOKEN_ENCRYPTION_KEY`、`CRON_SECRET` 为分别生成的 32 字节随机值；它们与 `GITHUB_CLIENT_SECRET` 已保存为 Production Secret。GitHub client ID、正式站点 URL、`PUBLIC_PREVIEW=false`、`ENABLE_DEV_AUTH=false` 已保存为 Production 配置。临时密钥导入文件已删除，密钥未进入仓库。

数据库与凭据均已投入正式部署。生产 OAuth 与公网 Codex 点亮的验收结果见上文；Preview 环境未接入生产数据库和密钥，继续使用无数据库体验模式。

## 还未验收的部分

- 强制跨实例故障切换、负载及云端高并发验收；当前生产验收为真实登录及一次完整 Codex 点亮流程。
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

## 0.6.0 开发验收（2026-12-07，尚未生产发布）

新增 find_people、结构化服务、逐账号核验摘要、匿名读者日统计、静态检查与分数分享页。v1 保留 AUTHOR_DECLARED / runtimeTested=false，新增静态检查字段避免破坏现有客户端。

隔离数据库成功应用全部迁移；标准 MCP SDK 检查返回 Schema，验证服务/隐私与跨协议日去重。浏览器已验证本地服务新增、保存与公开展示，以及合成分数页。完整测试结果见本次审阅记录；这不证明 X/YouTube 生产授权或真实两小时刷新已成功。

发布必须先确认生产迁移与代码上线，再运行首调脚本、发布 MCP Registry 0.6.0。旧 0.5.0 Registry 记录保留至新版本实际可用。生产应用审核、OAuth 凭据配置、配额以及真实账号长期刷新验收不通过单元测试替代。此轮未购买域名、未执行域名迁移。
