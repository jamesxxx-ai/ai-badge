# 我的 AI 作品

2026-12-06。此记录描述新增作品分区的实现与本地验收；不代表已合并或已发布到正式站。

## 用户流程

- 在 `/dashboard#creations-editor` 添加 Skill、Grok 模板、提示词模板、Agent 配置、工作流、知识包或 MCP 工具。每个用户最多 20 件。
- 填写名称、简介、适用 Agent；使用链接与正文至少提供一项。可补充导入步骤、来源、更新日期等使用说明。
- 单独保存作品；支持编辑、上下排序、逐件隐藏与删除。整个分区可以在公开设置中关闭。个人资料另行保存，不覆盖作品内容。
- 在 `/u/用户名#creations` 查看公开作品。访客无需登录即可打开使用链接、展开说明、复制或下载正文。没有公开作品时不显示空分区。
- 作者与适配情况为自述，不授予 MCP 验证状态，不增加活跃分。合成示例名片包含明确标注的 Skill 与 Grok 模板样例。

## 导出边界

Skill 文本没有 YAML 头部时，由作品名称生成合规 ASCII slug，并用 JSON 字符串转义简介作为 YAML 值，导出 `SKILL.md`。已有头部的内容原样保存与下载，不重写作者的权限或依赖声明。参考 [Agent Skills 格式规范](https://agentskills.io/specification)。

模板导出纯文本；其他类别导出 Markdown。下载不会执行内容。复杂 Skill 的脚本、附件与工作流的原生文件需通过作者填写的仓库或下载链接获取；本版本没有文件托管，也没有声称跨所有 Agent 一键安装。未对作者提供的完整 Skill 内容进行语义或执行验收。

## 存储与发布

- `SelfProfile.creationsJson` 保存作品数组及顺序；`VisibilitySetting.showCreations` 控制整个分区。已有账号默认作品为空。
- `PATCH /api/me` 复用现有会话鉴权、Origin 检查、严格输入校验和事务。作品 ID 只在当前用户数组中使用，不能选择其他用户更新。
- 公开 profile loader 在序列化前移除隐藏作品的全部正文、链接和元数据；作者读取保留所有作品用于编辑。
- `20261206100000_ai_creations` 仅新增两个带默认值的列。生产 `vercel-build` 会先执行 `prisma migrate deploy`；预览仍使用无数据库合成示例，不连接生产凭据。

## 已完成验收

- `npm test`：52 个测试通过，包括非法链接、无内容作品、数量和长度限制、重复 ID、隐藏内容过滤及导出格式。
- `npx tsc --noEmit` 与 `PUBLIC_PREVIEW=true npm run build` 通过。
- 在全新本地 PGlite 数据库应用 initial 和 ai_creations 两个 migration 成功；未接触生产数据库。
- `npm run test:mcp:integration`：原有 12 项 MCP/账号检查及新增 5 组作品检查通过。覆盖匿名/跨源拒绝、保存后读取、公开 HTML 不泄露私密正文与链接、分区隐藏、原子校验、编辑排序、账号隔离、清空作品后不显示分区。
- 通过浏览器在隔离测试账号新增 Skill 和 Grok 模板、保存并刷新，公开名片显示两张作品卡片。复制读回包含预期 Skill 元数据与正文，下载事件生成 `SKILL.md`，文件结构检查通过。
- 浏览器模拟 390 × 844 视窗：作品卡片展开正文与编辑表单均无横向溢出（document scrollWidth 384、innerWidth 390）；桌面布局正常。未声称实体手机测试或其他 Agent 导入运行验收。

## 复现

```bash
npm test
PUBLIC_PREVIEW=true npm run build
# 终端一，启动隔离本地数据库与开发站点
MCP_TEST_PORT=3134 MCP_TEST_PG_PORT=5559 npm run test:mcp:server
# 终端二
npm run test:mcp:integration
```

测试环境信息保存在被 git 忽略的 `.data/`；不可提交其中的会话或连接信息。
