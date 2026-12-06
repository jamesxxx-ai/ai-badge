# Agent 可靠读取优化

2026-12-06，基于 PR #3 的 Ora 67/C 基线。本轮优先修复可调用性与权限边界，不通过添加不适用协议或虚假能力满足检测。

## 客户端行为

- 新的 `/api/v1` 与三类 `/api/v1/u/...` 路由固定主要版本；旧路径保持相同响应且不重定向。可选 AI-Badge-API-Version 请求头拒绝不支持的版本，响应回显版本。破坏性变更使用新主版本；v1 退役至少提前 90 天公告并返回 Deprecation/Sunset，目前没有退役计划。
- REST、Markdown 名片、MCP POST 请求共享数据库计数，每 Vercel 来源 IP 每分钟 240 次；验证码仍有原先更严格的限制。返回 RateLimit-Limit/Remaining/Reset/Policy，超额返回 429 和 Retry-After。存储不可用时返回 503，不默默放行。
- 复用已有原子计数表，无 schema migration。仅保存带密钥的 HMAC IP 摘要。非 Vercel 自托管使用保守的主机共享桶；合成预览使用进程内限制，文档明确区别。文档/连接元数据和 OPTIONS 不消耗额度。
- 未知 API 路径返回 JSON 404；只读路由的写方法返回 JSON 405；不合法工具 ID 返回 JSON 400。浏览器跨域预检允许版本头并暴露重试/限额信息。
- MCP verify 增加覆盖成功与失败结果的输出 schema；成功返回一致的 JSON 文本与 structuredContent。原有验证码、Origin 和用户身份验证保留。
- MCP server card 使用官方 v1 schema，声明真实连接地址、协议版本、源码与图标；工具列表仍以实时 tools/list 为准。已通过官方仓库 schema 的 AJV 校验。
- Markdown 接入文档增加可解析标题、说明、canonical、更新时间；仓库提供与线上一致的 SKILL.md 和只读 MCP 配置。

## 浏览器 Agent

主页、文档和公开名片通过 document.modelContext 注册三个真实只读工具。输入会重新校验；执行时调用匿名 v1 HTTP 接口，credentials=omit；正文再次检查权限，外部 URL 不自动抓取；转到私有路由时通过 AbortSignal 注销工具。没有安装、执行、代写或读取浏览器会话的能力。

已在本机应用内浏览器通过原生 WebMCP 工具发现、调用清单和取得 Skill 正文，也验证未知名片的 NOT_FOUND。普通浏览器没有该实验性接口时不注册工具，页面/REST/远程 MCP 仍可用。单个支持浏览器的成功不代表所有浏览器支持。

## 隐私边界修复

发现历史/不完整账号缺少 visibilitySetting 时，读取器曾回退为 allowAgentRead=true。现在缺省为 false；补建设置与首次局部更新也默认关闭读取与排行榜。现有记录不会被改变，新登录账号原本就显式关闭读取。

## 验证

最终结果：71 项单元测试、24 组完整隔离集成检查和生产构建通过；官方 server-card schema 校验通过。原生浏览器 WebMCP 已实际读取清单与正文，并返回缺省隐私拒绝。

- 单元测试覆盖版本固定、额度拒绝、存储失败、IP 信任边界、浏览器输入校验、禁止外部抓取、正文读取二次权限检查及取消信号。
- 标准 MCP SDK 集成覆盖原点亮流程与新增结果 schema；原有账号/工具编辑与隐藏行为继续检查。
- 新增真实数据库并发、REST/MCP 共用 429、Retry-After、额度清理后恢复、v1 兼容、浏览器处理器通过 HTTP 获取正文及缺失隐私设置拒绝。
- 所有限流饱和和写操作仅在隔离本地数据库执行，不对正式站压测、不创建生产测试资料。

后续部署与 Ora 复扫结果单独记录；本文件不预先声明已达 80 分。

## 规范来源

- [Chrome WebMCP imperative API](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools)
- [MCP server card schema](https://github.com/modelcontextprotocol/ext-server-card/blob/main/schema.json)
- [Vercel request headers](https://vercel.com/docs/headers/request-headers)
