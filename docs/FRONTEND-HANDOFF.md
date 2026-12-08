# AI Badge 前端交接

更新日期：2026-12-08。范围：公开个人名片页视觉改版。品牌仍为 AI Badge；新名称和域名由项目负责人另行提供。

## 先打开这些入口

- [正式站](https://ai-badge.vercel.app/)
- [完整合成示例名片](https://ai-badge.vercel.app/u/alexchen)：人物、服务、作品、验证记录均为合成数据，不接受真实委托。
- [代码仓库](https://github.com/jamesxxx-ai/ai-badge)：以 `main` 为交接基线；用 `git rev-parse HEAD` 记录接手版本。
- [Agent 接入文档](https://ai-badge.vercel.app/docs) / [首次调用](https://ai-badge.vercel.app/docs/first-call)
- [示例 Markdown](https://ai-badge.vercel.app/u/alexchen/agent.md) / [工具清单 JSON](https://ai-badge.vercel.app/api/v1/u/alexchen/agent.json)

仓库为公开仓库，目前没有 LICENSE 文件；本轮没有选定开源许可证。无需提供生产数据库、OAuth 密钥或用户数据即可开展视觉开发。

## 已确定的产品和设计方向

名片既给人看，也供 Agent 读取：公开技能、可复用工具、服务报价及有来源的验证信息。保留深色背景与绿色强调色。

主要参考 Contra 的人物信息层级、作品展示、服务描述与报价布局；辅以 Base44 的简洁合作信息区。参考结构，不复制它们的品牌素材。

- [Contra 人物主页参考](https://mobbin.com/screens/f0badabe-3498-4724-8695-0946a1e88eb8)
- [Contra 服务详情参考](https://mobbin.com/screens/6abdc4a9-c517-43cf-b472-5996e6c6bafd)
- [Base44 个人主页参考](https://mobbin.com/screens/cdf1fb85-96aa-40e8-adc6-6a80a09ea131)

负责人已确认的顺序：**个人简介与读取/分享入口 → 合作信息摘要 → 导航 → 活跃记录 → Agent 工具 → 服务与报价 → 验证与贡献**。活跃记录是内容区第一项；关闭相关可见性开关时整项不显示。导航、滚动定位和实际 DOM 顺序须一致。

本轮只更新 `/u/[username]` 公开页。首页、`/try` 和 Dashboard 保留原有布局，暂不要求全站视觉重做。现有分享图也不是新名片页面的截图。

## 本地启动：前端开发不需要生产环境

需要 Node.js 22.x、npm。使用仓库锁文件，不随意升级框架。

```bash
git clone https://github.com/jamesxxx-ai/ai-badge.git
cd ai-badge
npm ci
npx prisma generate
PUBLIC_PREVIEW=true NEXT_PUBLIC_APP_URL=http://localhost:3000 npm run dev:next
```

打开 `http://localhost:3000/u/alexchen`。这种模式只用合成数据；登录、保存、MCP POST 等能力有意禁用，不能用它判定完整后端是否正常。无需复制 `.env.example`。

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
| `src/app/u/[username]/page.tsx` | 服务端加载公开档案、metadata、JSON-LD、页壳；保留 noindex 与公开字段过滤 |
| `src/components/ProfilePortfolio.tsx` | 新公开名片布局、内容顺序、导航与滚动高亮、合作摘要、复制与 Agent 入口 |
| `src/components/ActivityHeatmap.tsx` | 导出 `ActivityHeatmapSection`；分数、公式和热力图的现有交互 |
| `src/components/AiCreationsSection.tsx` | 工具卡片、输入输出、正文展开、复制与下载；`layout="portfolio"` 为新样式 |
| `src/components/ServicesSection.tsx` | 服务、币种金额、交付周期、档期与联系入口；保留旧 `card` 布局 |
| `src/components/ProfileShowcaseCard.tsx` | 旧卡片及验证/贡献区；新页通过 `evidenceOnly` 复用证据展示；首页和 `/try` 仍使用完整旧卡片 |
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

从最新 `main` 建功能分支，开 PR，给出桌面及手机截图、改动范围和验证结果。当前 Vercel 与 GitHub main 关联，合并会触发正式部署；工程师先交预览 PR，由负责人确认发布。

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

交付物：PR、预览链接、前后截图、测试结果与未覆盖事项。本文件随实现更新，避免交接说明和实际代码脱节。
