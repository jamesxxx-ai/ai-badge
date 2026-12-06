import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { getCurrentUser, isAdminUser } from "@/lib/auth";
import { ShieldCheck, Lock, Trash2, EyeOff } from "lucide-react";
import { isPublicPreview } from "@/lib/deployment-mode";

export default async function PrivacyPage() {
  const currentUser = await getCurrentUser();

  return (
    <div className="min-h-screen">
      <Navbar
        currentUser={
          currentUser
            ? {
                username: currentUser.username,
                displayName: currentUser.displayName,
              }
            : null
        }
        isAdmin={isAdminUser(currentUser)}
      />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-emerald-400" />
            <h1 className="text-2xl font-bold text-white">
              隐私说明与数据安全承诺
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            {isPublicPreview() && <strong className="mb-4 block rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-amber-200">当前为公开体验版：示例为合成数据，试填内容只在当前页面内存中展示，刷新后重置，不提交到服务器。未开放登录、账号绑定、MCP 验证或个人资料存储。托管平台可能保留常规访问日志。以下为完整功能模式的数据说明。</strong>}
            AI Badge 的核心设计原则是<strong>最小权限采集、零对话隐私侵入、可撤销后续公开访问</strong>。以下完整列出本系统收集的每一项数据及其用途：
          </p>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            <strong>🔒 MCP 验证不读取对话：</strong>
            当你使用 Cursor、Claude、Gemini CLI、Codex、Windsurf、ChatGPT 或 Cline 连接我们的远程 MCP 服务（<code>/api/mcp</code>）时，服务端<strong>仅接收一次性验证码（如 7F3K-92QX）以及 MCP 协议握手阶段客户端自动上报的 <code>clientInfo.name</code> 和 <code>clientInfo.version</code></strong>。verify 接口只接受验证码参数，不请求读取对话或文件。请不要把提示词、代码或文件内容放入验证码字段。MCP 客户端名称由客户端自行上报，连接徽章不代表官方身份、订阅或能力认证。
          </div>

          <section className="space-y-3 text-sm text-slate-300">
            <h2 className="text-base font-semibold text-white">
              一、我们收集的具体数据清单
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>AI 工具点亮验证（MCP）：</strong>验证码的 SHA-256 摘要（不保存原码）、使用时间、MCP 握手 <code>clientInfo</code>（客户端名称与版本号）、客户端协议版本、User-Agent 及用于防暴力刷接口的单向哈希 IP（<code>SHA-256</code>，不存明文 IP）。
              </li>
              <li>
                <strong>公开读取限流：</strong>按请求来源 IP 生成带服务端密钥的 HMAC 摘要，保存短期请求计数，不保存明文 IP。REST 与 MCP 共用每分钟额度；过期计数由定时维护任务清理。浏览器 Agent 只读请求不携带账号 Cookie。
              </li>
              <li><strong>按需求发现：</strong>默认关闭，只在本人同时开启发现和 Agent 读取后建立公开搜索索引。搜索词用于匹配，不交给模型执行、不作为个人履历保存。公开条目可能被他人保存；关闭开关能阻止后续本站读取，无法撤回外部副本。noindex 不是访问控制。</li>
              <li><strong>服务与作品：</strong>保存作者填写的服务、报价、交付周期、档期、公开 HTTPS 联系链接与可复用作品。不开通站内询价或付款。作品静态检查只访问其公网 HTTPS 地址并读取有限内容或 MCP 工具列表，不执行作者代码。</li>
              <li><strong>匿名读取统计：</strong>成功获取本站作品正文时，以每日日期、来源 IP 与 User-Agent 生成 HMAC，按作品与日期去重，REST/MCP 共用计数。不保存原始 IP；日明细保留 90 天，累计次数单独保存。统计不是认证 Agent 数量。作者可隐藏统计；删除作品会清除对应统计。托管平台可能另有常规访问日志。</li>
              <li>
                <strong>X（主账号 OAuth 2.0）：</strong>公开用户名、昵称、头像 URL，以及公开粉丝数、关注数、发帖数（权限范围：<code>tweet.read users.read offline.access</code>）。
              </li>
              <li>
                <strong>YouTube（Google OAuth 2.0）：</strong>仅申请只读权限 <code>youtube.readonly</code>，读取本人频道标题、公开订阅数、视频数与总播放量。
              </li>
              <li>
                <strong>LinkedIn（OpenID Connect）：</strong>仅使用官方 <em>Sign In with LinkedIn</em>（<code>openid profile email</code>）核验账号归属，绝不抓取任何 LinkedIn 页面数据。
              </li>
              <li>
                <strong>GitHub（OAuth 最小权限）：</strong>使用空 scope 的公开只读授权，读取公开仓库星数、话题标签、公开贡献日历与合并进他人公开仓库的 PR 统计，绝不请求私有仓库权限（<code>repo</code>）。
              </li>
              <li>
                <strong>Hugging Face（OAuth 2.0）：</strong>通过官方 <code>openid profile</code> 验证身份，并拉取公开模型、数据集、Spaces 的数量及公开下载量与点赞数。
              </li>
              <li>
                <strong>自述信息：</strong>你主动填写的个人简介、城市、擅长标签、产品链接、黑客松奖项与求职/招聘状态。
              </li>
              <li>
                <strong>我构建的 Agent 工具：</strong>你主动提交的作品名称、类型、简介、适用 Agent、使用链接、模板正文和使用说明会随资料保存。公开作品可被访客复制或下载；隐藏单件作品或关闭整个分区后，其链接与正文不会出现在公开名片中。已被别人复制的内容无法远程撤回。开放 Agent 读取接口时，公开名片摘要、公开工具的运行条件与实际内容入口可通过 JSON、Markdown 和 MCP 只读接口获取；隐藏项会在输出前移除。关闭该接口后不再提供这些入口，但公开名片上的内容仍可被访客阅读。作品及兼容性为作者自述，与 MCP 连接验证分开展示。
              </li>
            </ul>
          </section>

          <section className="grid gap-4 sm:grid-cols-3 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <Lock className="h-5 w-5 text-cyan-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                令牌 AES-256-GCM 加密
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                所有第三方平台的 Access Token 与 Refresh Token 在落库前均经过服务端密钥 AES-256-GCM 认证加密存储。
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <EyeOff className="h-5 w-5 text-amber-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                逐项公开与隐藏控制
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                你可以在编辑页对每一个模块、每一个绑定账号、甚至每一个点亮的工具单独设置公开或隐藏。
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <Trash2 className="h-5 w-5 text-red-400" />
              <h3 className="mt-2 text-sm font-semibold text-white">
                随时解绑与彻底删号
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                支持随时解绑任意平台销毁加密令牌，或在编辑页底部一键永久删除账号及所有快照与日志。
              </p>
            </div>
          </section>

          <div className="border-t border-slate-800 pt-4 text-xs text-slate-400">
            <Link href="/" className="text-emerald-400 hover:underline">
              ← 返回首页
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
