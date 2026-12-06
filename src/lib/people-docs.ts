export function peopleDocs(base:string){return `# AI Badge：按需求找人、服务与核验

AI Badge 是 agent 时代的个人名片。只搜索主动开启「可被发现」且允许 Agent 读取的用户。空结果正常，不代表平台推荐或担保。

## 首次搜索 / Find people

GET ${base}/api/v1/people?skill=mcp&limit=5

skill（1–40 字）和 need（1–200 字）至少一个必填。limit 默认 5，最多 10；不提供翻页或空查询全站名录。查询是文本匹配，不会发送给 LLM 执行。

MCP 连接 ${base}/api/mcp，按 [初始化说明](${base}/docs/mcp.md) 建立会话，然后调用：

~~~json
{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"find_people","arguments":{"skill":"mcp","limit":5}}}
~~~

真实站点可能尚无符合条件的自愿公开用户，下面是有效的空返回：

~~~json
{"people":[],"bounded":true,"trust":"Only opted-in public fields. Author statements and anonymous traffic are not recommendations.","isDemo":false}
~~~

非空 people 每项包含 username、displayName、headline、profileUrl、agentUrl、tags、verification.oauthVerified/semiVerified、availability、servicesCount、matched.skill/need。usage30d 仅在作者开放统计时提供，表示匿名读者日次数。跟随 agentUrl 读取服务详情，再按用户需求选择联系方式；不自动发消息、下单或付款。

## 限流和匹配公式

搜索 REST/MCP 共享每 IP 每分钟 30 次、每天 500 次。REST 429 带 Retry-After 与 RateLimit-*；MCP 工具错误带 RATE_LIMITED 与 retryAfterSeconds。普通读取另有共享每分钟 240 次限额。自托管未配置可信边缘时，所有客户端共用保守限额。

候选最多 200 个；中文 need 用 Unicode 分词，skill 标签精确命中 +3、正文包含 +1，need 每个命中词 +1，最多 +10。排除零相关性后，依次按有近期 OAuth/API 核验、相关性、OAuth 数量、MCP 连接数、匿名读取的小权重（log(1+n)，上限 3）、索引更新时间、用户名排序。这是透明匹配规则，不是能力排名。限制查询、结果数量与速率可以降低批量抓取，不能保证公开资料无法被枚举。

搜索结果会重新读取当前可见字段；旧索引只用于候选筛选。隐藏字段即时从结果移除，索引更新失败可能延迟新字段被搜到，定时任务会重建。关闭发现会删除索引。HTML 名片可按已知链接访问；noindex 不是访问控制。

## 服务与报价

get_profile / profile.json / agent.md 的 services 使用同一白名单投影：title、description、tags、price（min/max 十进制金额、minMinor/maxMinor 整数、currency、unit）、deliveryDays、availability、availableFrom、contact、provenance=SELF_REPORTED。JPY 最小单位为 1，其余支持币种 USD/CNY/EUR/GBP/HKD/SGD 为 100。价格、档期与交付承诺均由作者自述。关闭 showServices 或单项 isPublic 后，API、MCP、JSON-LD 与搜索均隐藏。

## 证据含义

VERIFIED：OAuth 证明账号归属，并有近期授权 API 指标；默认有效窗口 7 天。OWNERSHIP_VERIFIED 只表示账号归属（如 LinkedIn），不计入已验证指标项。STALE 为旧数据，REAUTH_REQUIRED 需要重新授权，SELF_REPORTED 是作者声明。verifiedAt 与 metricsVerifiedAt 分开；历史首次验证时间未知则为 null，不能推测。MCP 连接不证明官方客户端身份、能力或订阅。真实 X/YouTube OAuth 上线仍依赖各平台应用配置、审核与实际账号验收。

## 匿名读取与静态检查

成功获取本站 INLINE 正文才计数，REST/MCP 共用「作品 × UTC 日期 × IP/UA HMAC」去重；同日换协议不增加次数。每天更换 HMAC 输入，不保存原始 IP。匿名计数可以被多地址刷量，不是认证 Agent 数量；作者登录后通过 REST 自读不计，匿名 MCP 无法识别自读。日明细保留 90 天，总次数单独累计；删除作品会删除统计。关闭统计后 UI、Agent 与搜索不输出用量。

静态检查只检查导出语法、HTTPS 可达性或 MCP initialize/tools/list。外部探测仅 HTTPS/443，DNS 全部解析地址必须为公网，锁定实际连接 IP、不跟随重定向、限制时间与 256 KiB 响应，不执行作者代码。保存内联作品自动检查，外链排队或由作者点击检查；检查与类型、格式、内容/入口的联合哈希绑定（staticCheck.contentSha256；不同于 entry.sha256 的正文校验和），7 天后标记过期。外链内容可能在检查后变化。

v1 verification.status 继续为 AUTHOR_DECLARED，runtimeTested 始终 false；另有 staticCheck.status。已静态检查不等于沙箱执行通过。L2 沙箱与 L3 签名回执尚未开放。

## 可发现度分数

这是自愿公开的信息完整度，既不是能力评级，也不是 Ora 分数。资料 30：头像 5、30 字简介 8、城市 2、3 个技能 6、产品链接 4、作品 5；核验 30：GitHub 10、X 8、YouTube 8、HF 4，仅近期 OAuth/API；服务 25：服务 8、价格 6、周期 4、档期 4、联系方式 3；Agent 15：允许读取 5、主动发现 5、作品运行环境/输入/输出完整 5。多条相同服务不叠加，匿名流量不加分。

/u/{username}/score 的页面与图片都重新检查发现、Agent 读取和分数公开开关。关闭任意开关即停止本站访问，第三方已保存的截图无法撤回。分享卡与原 AI Activity Score 独立。不必为了分数公开不愿公开的信息。
`}
