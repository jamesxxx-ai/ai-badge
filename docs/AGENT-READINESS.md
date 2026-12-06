# Agent 发现与读取优化

2026-12-06。Ora 已有域名报告为 23/100（scanId 791174，扫描时间 14:27:06 UTC）。截图中的“没有 MCP / API”意味着扫描没有发现它们；正式站实际已有 `/api/mcp` 验证工具和用户工具 JSON。此前缺少首页发现链接、接入文档、OpenAPI、站点地图及 Markdown 表示，MCP 也不能读取作者工具。

## 产品目标

给 Agent 一个首页或公开名片链接，它就能发现接口、理解返回字段、选出适用工具、获得真实内容，并识别权限拒绝。私有编辑台仍需本人登录；不以取消登录或公开隐藏内容来提高评分。

## 本次实现

- 首页导航与 HTTP Link：指向 API 文档、OpenAPI、llms.txt、站点地图和 ARD；主页含真实 SoftwareApplication JSON-LD 与代码库链接。
- `/docs` 和 `/docs.md`：公开的 API / MCP 使用条件、示例、输入输出、错误、重试、版本和权限说明。
- `/llms.txt`、`/docs/llms.txt`、`/index.md`、`/auth.md`、`/agents.md`、`/skill.md`：机器可读入口与可直接读取的使用流程。内容来自同一组构造函数。
- `robots.txt` 允许公开抓取，同时列出私有路径；sitemap 仅列站点自身页面和合成示例，不枚举用户。
- `/openapi.json` 定义真实、无登录的只读操作；`/.well-known/api-catalog` 用 linkset 关联说明和文档。
- `/.well-known/ard.json` 指向真实 API、MCP server card 和使用 Skill；`/.well-known/mcp.json` 提供准确连接地址。未声称支持 A2A、委托 OAuth 或 MCP Apps。
- `/api/u/{username}/profile.json` 仅输出明确选取的公开摘要；排除数据库 ID、角色、私有设置、同步错误与账号内部字段。
- 首页、文档页和公开名片支持明确的 `Accept: text/markdown`，保留 `Vary: Accept`。名片显式 Markdown 地址为 `/u/{username}/agent.md`。
- MCP 增加 `get_profile`、`list_profile_tools`、`get_tool_content` 三个只读工具及真实文档资源、工具资源模板；输入与输出均有 schema。
- 公开 HTTP 和 MCP 使用同一读取模块，读取开关、单项隐藏、分区隐藏均逐次检查；作者会话也不能绕过。
- 工具正文按需读取，清单不嵌入所有正文；保留内容 SHA-256。外部文件、工具包或服务仅返回引用，本站不自动抓取或执行。

不增加数据库字段，不修改既有 OAuth 登录、验证码、点亮证据或权限默认值。预览仍只开放合成数据 REST 读取，MCP 调用和账号写入保持禁用。

## 验证方式

1. 单元测试覆盖 Markdown 内容协商、发现契约和共享读取权限。
2. 生产构建完成后再启动隔离本地服务，避免共用 `.next` 时与开发服务冲突。
3. 集成脚本从首页发现真实文档和接口，使用官方 MCP SDK 初始化、列出工具、读取资源和获取正文；核对 HTTP 与 MCP 正文一致、SHA-256 一致及输出 schema。
4. 使用隔离账号验证隐藏条目、关闭读取和隐藏分区时 REST / Markdown / MCP 的一致拒绝。
5. 保留既有 MCP 防重放、账号隔离和作品持久化检查。

## 验证结果

- 61 项单元测试通过，生产构建通过。
- 既有 18 组 MCP、账号与工具分区集成检查通过；新增 3 组发现、标准 MCP SDK 和跨接口权限检查通过。
- 标准 SDK 验证了成功结果的输出 schema，也验证隐藏条目的错误返回；错误结果不携带不符合成功 schema 的 structuredContent。
- 浏览器检查 `/docs` 的入口链接、接入说明及桌面排版通过。
- 测试仅写入隔离本地数据库；未更改生产资料或作者的读取开关。本次变更尚未部署正式站。

## 评分边界

不能把文档存在等同于实际可调用；也不能把正文下载成功等同于第三方 Agent 安装或运行通过。当前工具仍为作者声明、运行未实测。

Ora 的搜索排名、包注册、应用目录、支付和其他协议检查不都适用于本产品。没有创建虚假的 SDK、SLA、付款接口或 OAuth 元数据来满足检测。新分数只能在目标部署可公开抓取后重新扫描得到；当前不声明分数已提高。

## 参考

- [Ora 官方 API 与 CLI 文档](https://ora.ai/docs)
- [MCP Resources](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)
- [ARD v0.91 提案](https://agenticresourcediscovery.org/spec/)
- [RFC 9727 API Catalog](https://www.rfc-editor.org/rfc/rfc9727.html)
