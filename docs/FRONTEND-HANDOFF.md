# Here 前端交接

更新日期：2026-12-08。用户已确定品牌为 **Here**，定位为 **Agent 时代的个人主页**，传播文案为 **让人了解你，让 Agent 读懂你。**

本轮是待审阅的品牌与前端改版，**未合并 main，未发布正式站**。接手 `codex/here-brand-preview` 分支；它基于已发布的 `0336de8`。不要误把正式站的 AI Badge 版本当成 Here 改版结果。品牌名已由用户选择，商标和新域名可用性尚未完成核查。

## 可直接转发的任务说明

请基于 `codex/here-brand-preview` 继续优化 Here：一个供人浏览、也供 Agent 读取的个人主页产品。品牌、首页结构和活跃记录靠前的顺序已确定。优先改善字体、留白、移动端、组件维护性，以及首页、个人主页和编辑台的视觉一致性。保留 Agent 数据接口、公开权限和来源标注。交付功能分支 PR、可打开的预览、桌面与手机截图、测试结果；由负责人确认后发布。纯前端开发使用合成数据，不需要生产密钥。

## 先打开这些入口

- [Here 首页预览](https://ai-badge-git-codex-here-brand-preview-jamesxs-projects.vercel.app/) / [个人主页预览](https://ai-badge-git-codex-here-brand-preview-jamesxs-projects.vercel.app/u/alexchen)
- [草稿 PR #11](https://github.com/jamesxxx-ai/ai-badge/pull/11)，页面代码基线 `846ebfc`；后续仅文档/截图更新见 PR。
- 预览受 Vercel 访问保护，需有权限的账号登录。工程师没有权限时，可先看 [桌面截图](previews/here-home-desktop.jpg) / [手机截图](previews/here-home-mobile.jpg)，再按下文在本地运行；公开代码不依赖 Vercel 登录。

- [正式站，当前仍是上一版](https://ai-badge.vercel.app/)
- [完整合成示例名片](https://ai-badge.vercel.app/u/alexchen)：人物、服务、作品、验证记录均为合成数据，不接受真实委托。
- [Here 改版源码](https://github.com/jamesxxx-ai/ai-badge/tree/codex/here-brand-preview)：以该分支为本轮交接基线；用 `git rev-parse HEAD` 记录接手版本。
- [Agent 接入文档](https://ai-badge.vercel.app/docs) / [首次调用](https://ai-badge.vercel.app/docs/first-call)
- [示例 Markdown](https://ai-badge.vercel.app/u/alexchen/agent.md) / [工具清单 JSON](https://ai-badge.vercel.app/api/v1/u/alexchen/agent.json)

仓库为公开仓库，目前没有 LICENSE 文件；本轮没有选定开源许可证。无需提供生产数据库、OAuth 密钥或用户数据即可开展视觉开发。

## 已确定的产品和设计方向

核心是“我的个人主页”：我是谁、正在做什么、创造了什么、如何合作。Agent 可读取是主页的基础能力。验证记录作为信息依据，不把产品定义为认证平台、徽章工具、作品商城或自动雇佣市场。

品牌规范：

- 名字始终写 `Here`；字标中的绿色句点是视觉符号，不属于名字或 URL。
- 使用 `src/lib/brand.ts` 中的定位与文案；共用 `BrandWordmark`，不重新加入奖章、机器人、MVP 标签或大面积发光渐变。
- 深色底 `#090d16`、近白正文、薄荷绿 `#6ee7b7`。绿色重点用于句点、活跃热力图与强调；用留白、字体和细分隔线区分层级。
- 首页 H1：“你的个人主页，为 Agent 时代而生。”；主要 CTA：“创建我的主页”；辅助 CTA：“探索示例”。不再以“找到你、信任你、雇你”为首页主叙事。
- 人物页面让个人姓名成为视觉主角；平台品牌保持克制。所有示例始终标注合成数据。

主要参考 Contra 的人物信息层级、作品展示、服务描述与报价布局；辅以 Base44 的简洁合作信息区。参考结构，不复制它们的品牌素材。

- [Contra 人物主页参考](https://mobbin.com/screens/f0badabe-3498-4724-8695-0946a1e88eb8)
- [Contra 服务详情参考](https://mobbin.com/screens/6abdc4a9-c517-43cf-b472-5996e6c6bafd)
- [Base44 个人主页参考](https://mobbin.com/screens/cdf1fb85-96aa-40e8-adc6-6a80a09ea131)

负责人已确认的顺序：**个人简介与读取/分享入口 → 合作信息摘要 → 导航 → 活跃记录 → Agent 工具 → 服务与报价 → 验证与贡献**。活跃记录是内容区第一项；关闭相关可见性开关时整项不显示。导航、滚动定位和实际 DOM 顺序须一致。

本轮已实现：新字标、H 句点 favicon、重构首页与合成主页预览、登录 CTA 层级、个人主页文案、站内品牌文字与 metadata、首页独立 OG 图、个人/分数分享图品牌、Markdown 与 Agent 文档显示名称。首页不再嵌入整张旧展示墙。

个人页维持已确认布局；活跃卡片去掉装饰渐变。`/try` 与 Dashboard 仅同步文案和共用导航，编辑布局没有重做。没有新增封面上传、主题选择、拖拽排序等功能，也没有修改评分或验证逻辑。

兼容性：仓库名、域名、OAuth 回调、数据库、Cookie、API 路径、`ai-badge` / `aibadge://` 协议标识、MCP Registry 命名空间和版本保持不变。技术配置中仍可能出现旧名称；文档注明 Here 原名 AI Badge。域名迁移和目录重新发布另行处理。

## 本地启动：前端开发不需要生产环境

需要 Node.js 22.x、npm。使用仓库锁文件，不随意升级框架。

```bash
git clone https://github.com/jamesxxx-ai/ai-badge.git
cd ai-badge
git switch codex/here-brand-preview
npm ci
npx prisma generate
PUBLIC_PREVIEW=true NEXT_PUBLIC_APP_URL=http://localhost:3000 npm run dev:next
```

打开 `http://localhost:3000/` 和 `http://localhost:3000/u/alexchen`。这种模式只用合成数据；登录、保存、MCP POST 等能力有意禁用，不能用它判定完整后端是否正常。无需复制 `.env.example`。本地链接依赖开发进程持续运行；需要跨电脑交接时使用 PR 的 Vercel 预览。

需要编辑/隐私/完整 MCP 联调时，先停掉普通 Next 开发进程，再启动隔离测试环境：

```bash
npm run test:mcp:server
```

它创建独立本地 PGlite 数据库，默认页面端口 `3124`、数据库端口 `5549`。保持进程运行，在另一终端执行：

```bash
node scripts/check-first-call.mjs http://127.0.0.1:3124
node scripts/check-people-services.mjs
```

第二个脚本会修改、清理本地测试账号，不能用于生产。`.data/mcp-test-runtime.json` 包含本地测试会话，不要提交或发送。普通开发与生产构建共用 `.next`，不要同时运行。

## 代码入口

技术栈：Next.js App Router、React 19、TypeScript、Tailwind CSS 3、Lucide 图标、Prisma/PostgreSQL。精确依赖版本见 `package-lock.json`。

| 文件 | 职责 / 修改注意 |
| --- | --- |
| `src/lib/brand.ts`、`src/components/BrandWordmark.tsx` | 品牌定位、描述和共用字标；改文案时统一入口 |
| `src/app/page.tsx` | Here 首页、合成主页预览、四个内容方向、Agent 说明和登录区 |
| `src/components/Navbar.tsx`、`LoginActionPanel.tsx` | 共用导航、登录/预览 CTA；配置了 GitHub 时优先展示真实登录 |
| `src/app/icon.svg`、`src/app/opengraph-image.tsx` | favicon 与首页独立分享图；后者采用英文文案避免新增字体依赖 |
| `src/app/u/[username]/page.tsx` | 服务端加载公开档案、metadata、JSON-LD、页壳；保留 noindex 与公开字段过滤 |
| `src/components/ProfilePortfolio.tsx` | 新公开名片布局、内容顺序、导航与滚动高亮、合作摘要、复制与 Agent 入口 |
| `src/components/ActivityHeatmap.tsx` | 导出 `ActivityHeatmapSection`；分数、公式和热力图的现有交互 |
| `src/components/AiCreationsSection.tsx` | 工具卡片、输入输出、正文展开、复制与下载；`layout="portfolio"` 为新样式 |
| `src/components/ServicesSection.tsx` | 服务、币种金额、交付周期、档期与联系入口；保留旧 `card` 布局 |
| `src/components/ProfileShowcaseCard.tsx` | 旧卡片及验证/贡献区；新页通过 `evidenceOnly` 复用证据展示；`/try` 仍使用完整旧卡片 |
| `src/components/ProvenanceBadge.tsx` | 来源与可信度标签，不能以装饰徽章代替 |
| `src/lib/profile-loader.ts` | 公开字段和隐私开关过滤；客户端拿到的是 `PublicProfile` |
| `src/lib/agent-projection.ts`、`agent-reader.ts`、`agent-manifest.ts` | Agent 字段投影、共用读取链路、工具正文和哈希 |
| `src/lib/services-input.ts` | 服务校验与货币精度；JPY 不能统一按 100 换算 |
| `src/app/dashboard/page.tsx` | 编辑台；不在本轮视觉改版范围 |

## 可继续优化的内容

优先改进排版、留白、字体、对比度、移动端阅读和组件维护性。建议拆分 `ProfilePortfolio` 中的简介、分享面板、合作摘要和导航，保持数据输入契约不变；验证与贡献区域仍复用大组件，后续可以逐步拆分。

要覆盖长昵称/简介/标签、无头像、无作品、无服务、隐藏活跃度、关闭 Agent 读取等状态。合作摘要描述的是某一项服务，不能把不同服务的最低价、最快交付和最佳档期拼成一个不存在的承诺。手机上允许导航横向滚动，但整页不应横向溢出。

前端可提案调整视觉细节；新增功能、数据采集、评分公式、改名/域名、SDK、交易闭环单独确认范围。X / YouTube 的真实授权与长时间刷新验收不属于本次视觉交接的已验证能力。

## 必须保留的行为

1. **可读内容在服务端 HTML 中存在。** 不要把作品、服务或验证资料改成点击标签后才请求并渲染；锚点导航可以增强，但 Agent 不执行 JavaScript 也应能读到公开内容。
2. 保留 Markdown/JSON alternate、JSON-LD、canonical、`Accept: text/markdown` 协商、`/api/v1` 与 MCP 读取入口及现有兼容 URL。不要为了视觉改版改变它们的 schema、状态码或正文哈希。
3. 隐藏字段、私有服务和关闭读取的账号按现有规则过滤；搜索只含 opt-in 用户。不要把 owner 数据传入公开客户端组件再仅用 CSS 隐藏。保持非 opt-in 页面的 noindex 和受保护资源的 404。
4. OAuth 核验、MCP 连接、自述、静态检查和运行测试是不同概念。用量是匿名读取统计，不是认证 Agent 数量。所有合成示例保留明确标记。
5. 保留工具正文展开、复制、下载、输入/输出、依赖和使用方法；保留来源说明、分享与联系链接。复制失败需反馈；外链保持安全属性。
6. 原页面是公开资料，关闭 Agent API 不会令公开 HTML 变成私密内容；不要写成“禁止所有 Agent 抓取”。

## 提交与验收

在本轮改版合并前，从 `codex/here-brand-preview` 建自己的工作分支；合并后从最新 `main` 开始。开 PR，给出桌面及手机截图、改动范围和验证结果。当前 Vercel 与 GitHub main 关联，合并会触发正式部署；工程师先交预览 PR，由负责人确认发布。

最低自动化检查：

```bash
npm test
PUBLIC_PREVIEW=true npm run build
git diff --check
```

页面测试需真实浏览器检查 390px 手机与 1280px 桌面：内容顺序、锚点不被吸顶栏遮挡、空状态、长文字、复制失败反馈、正文展开和下载。模拟手机视口不等于已验证真实手机 Safari/微信。

涉及 Agent 数据或公共组件时，再跑上面的隔离联调脚本。正式部署后可只读验证：

```bash
node scripts/check-first-call.mjs https://ai-badge.vercel.app
```

并检查 HTML 的内容顺序、示例服务、Markdown/JSON 与 MCP 返回。不要把本地单测、Ora 评分或“页面打开正常”单独当作完整产品验收。

品牌回归还需要检查首页 `/opengraph-image`、个人 OG、浏览器标题、分享文案、`/index.md`、`/llms.txt` 与 `/docs`。运行 `node scripts/check-searchable-docs.mjs http://127.0.0.1:3124` 验证单一 H1、canonical、文档链接和 Markdown 协商。

交付物：PR、预览链接、前后截图、测试结果与未覆盖事项。本文件随实现更新，避免交接说明和实际代码脱节。

## 本轮验收记录（2026-12-08）

- 90 项现有单测通过；生产构建通过，最终预览构建状态以 PR 检查为准。
- 桌面与 390px 手机浏览器检查：Here 字标、首页/个人页无整页横向溢出、创建入口、活跃区定位与高亮。
- 首页及四个文档页：服务端 HTML、单一 H1、canonical、站点验证标记、Markdown 协商、sitemap 和文档索引检查通过。
- 隔离环境真实 MCP 客户端：握手、工具定义、公开档案、工具清单、正文读取、缺失资源错误和 Skill SHA-256 检查通过。
- 本地服务/搜索联调通过：显式 opt-in、服务投影、CSRF、JSON-LD、隐藏与删除索引、分数隐私、跨协议用量去重及第 31 次搜索返回 429。
- Vercel 预览构建 Ready；已检查线上首页/个人页、手机断行、品牌、内容顺序。截图为合成数据预览。
- 新首页 OG 已生成并目视检查。本轮没有生产发布、真实手机 Safari/微信、真实 OAuth 或第三方 Ora 复测。
- 本地联调第一次在 Next 启动阶段停滞超时；移开生成缓存后重启恢复，并重新执行检查。没有把该超时计为接口通过。
