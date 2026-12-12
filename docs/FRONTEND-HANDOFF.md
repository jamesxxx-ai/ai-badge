# Here 前端交接

更新：2026-12-12。用户批准了 **Tempo 风格的纯英文首页 v2**。以发布后的 `main` 为准；旧 PR #11 和旧 Contra 预览只作历史记录，不再是视觉基线。

## 定位与设计

Here：**Your personal home in the agent era.** 首页标题分两行：**Agents meet People** / **Right Here.** 副标题：**Made for people. Connectable by agents.**

首页现为六个区块：定位、市场空位、人类/Agent 双视图、证据与控制、路线图、创建入口。新增 `src/lib/home-copy.ts` 集中管理首页文案，`src/components/home/*` 拆分内容区块，`src/app/home.css` 存放首页样式。双视图均为明确标记的合成示例；JSON 是说明性结构，实际接口仍以 `/docs` 为准。NEXT / ROADMAP 内容不是已上线功能。分享图、首页 metadata 和 `/index.md` 使用同一定位；REST/MCP 数据契约未改。

- 中性灰 `#f4f4f4` 页面、白色内容卡、近黑文字/按钮、细灰分隔线；绿色仅用于活动和有限的证据提示。
- 居中首页标题、轻量弧线背景、悬浮圆角导航、较大的留白。参考 Tempo 的节奏，不复用其品牌资产。
- 公开个人页顺序：简介 → 导航 → **活跃记录** → 作品 → 服务 → 来源与贡献。详情用原生 `details` 收起，内容仍在服务端 HTML 中。
- 界面、校验信息、内置示例和开发者文档为英文；不改写真实用户提交的内容。
- 账号连接、MCP 握手、静态检查、自述、运行测试始终分别标注。匿名 reader-days 不称为认证 Agent 数。

## 域名切换

主域名为 `heyhere.vercel.app`。保留 `ai-badge.vercel.app`：旧网页和 OAuth start 入口 307 跳至新站；Markdown、REST、MCP、原回调与注册证明继续直接响应。仅当 `NEXT_PUBLIC_APP_URL` 设为新域名时启用跳转，生产回滚可恢复该变量。会话 cookie 不跨域，已有用户首次进入新站需要重新登录。GitHub OAuth App 保留两个精确回调，不启用通配符；`MCP_ALLOWED_ORIGINS` 保留旧来源。

## 入口

- 正式站：https://heyhere.vercel.app/
- 合成个人页：`/u/alexchen`（人物、作品、服务和活动为示例，不接受真实委托）
- Agent 简明入口：`/for-agents`；完整文档：`/docs`
- 登录：`/login`；真实编辑台：`/dashboard`；无需登录的临时试填：`/try`
- REST：`/api/v1/u/alexchen/profile.json`、`/api/v1/u/alexchen/agent.json`
- Markdown：`/u/alexchen/agent.md`；MCP：`/api/mcp`
- 源码：https://github.com/jamesxxx-ai/ai-badge （公开仓库；未选定开源许可证）

## 代码与数据边界

| 文件 | 职责 |
| --- | --- |
| `src/app/globals.css` | 新设计变量、布局、响应式，以及旧编辑组件的中性主题适配 |
| `src/lib/brand.ts`、`BrandWordmark.tsx` | 英文定位与共用字标 |
| `src/app/page.tsx`、`HereElements.tsx`、`HereReadingPreview.tsx` | 首页、合成卡片、阅读视角切换 |
| `Navbar.tsx`、`LoginActionPanel.tsx`、`src/app/login/page.tsx` | 登录、退出、创建/编辑入口，保留真实 OAuth 流程 |
| `src/app/u/[username]/page.tsx`、`ProfilePortfolio.tsx` | SSR 公开主页、JSON-LD、隐私 metadata、活跃优先布局 |
| `AiCreationsSection.tsx`、`ServicesSection.tsx` | 使用真实公开数据的作品与服务，正文展开/复制/下载 |
| `ProfileShowcaseCard.tsx`、`ActivityHeatmap.tsx` | 完整证据详情和透明计分公式 |
| `src/app/dashboard/page.tsx` | 先编辑资料，再展开工具/账号/高级设置；保存 API 未改 |
| `BadgePlayground.tsx` | 临时试填和实时预览；不保存、不上传、刷新重置 |
| `src/app/for-agents/page.tsx` | 简化 Agent 接入页，链接真实 Markdown/API/MCP 文档 |
| `src/lib/catalog-language.ts` | 读取时翻译旧版内置工具说明；不迁移数据库、不覆盖自定义文字 |
| `profile-loader.ts`、`agent-projection.ts`、`agent-reader.ts` | 公开过滤、Agent 白名单投影、共用读取链路 |

继续优化可以优先拆分 `ProfilePortfolio` 和 Dashboard 大组件、清理旧 Tailwind 主题适配、改进表单标签和 keyboard focus。保持公开数据输入契约，避免把 owner 数据传到公开组件后仅用 CSS 隐藏。

仓库、域名、OAuth 回调、Cookie、数据库、`ai-badge` / `aibadge://` 协议标识、API schema、MCP Registry 命名空间保持兼容。不需要生产密钥即可做前端开发。本轮没有数据库迁移、SDK 或交易功能。

## 本地运行

Node.js 22；使用现有锁文件。

```bash
npm ci
npx prisma generate
PUBLIC_PREVIEW=true NEXT_PUBLIC_APP_URL=http://localhost:3000 npm run dev:next
```

PUBLIC_PREVIEW 只有合成数据和试填，不开放真实写入。完整联调使用隔离环境：

```bash
npm run test:mcp:server
# 另一终端
npm run test:mcp:integration
node scripts/check-searchable-docs.mjs http://127.0.0.1:3124
```

隔离环境默认端口 3124 / 5549，绝不使用生产数据库。`.data/mcp-test-runtime.json` 含本地测试会话，不得提交或发送。开发进程和生产构建共用 `.next`，不要同时运行。

## 验收与发布

```bash
npm test
PUBLIC_PREVIEW=true npm run build
git diff --check
```

必须浏览器检查首页、个人页、试填、登录、编辑台和 Agent 页，覆盖桌面及 390px 视口；视口模拟不等于真实手机 Safari/微信验收。检查长文本、空资料、关闭热力图、隐藏服务、关闭 Agent 读取等状态。保留 SSR、JSON-LD、noindex、Markdown 协商、旧 API aliases、隐私过滤和共享限流。

main 合并触发 Vercel 正式部署。未来改动先交功能分支 PR 和预览，由负责人决定发布。发布后只读验证：

```bash
node scripts/check-english-ui.mjs https://heyhere.vercel.app
node scripts/check-first-call.mjs https://heyhere.vercel.app
node scripts/check-searchable-docs.mjs https://heyhere.vercel.app
```

本轮浏览器已检查桌面/390px 个人页、复制作品、试填实时更新、本地登录、资料保存、移动编辑台和 Agent 简明入口。自动化结果与最终提交、部署状态见发布 PR。没有把真实 X/YouTube OAuth、真实手机或 Ora 重扫作为本轮已验收能力。
