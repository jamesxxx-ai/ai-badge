import { ProvenanceBadge } from "./ProvenanceBadge";
import { currencyScale, type PublicService } from "@/lib/services-input";
const units = { FIXED: "固定价", HOURLY: "小时", PER_TASK: "任务", PER_PROJECT: "项目" };
const availability = { AVAILABLE: "可接单", LIMITED: "档期有限", UNAVAILABLE: "暂不接单" };
export function ServicesSection({ items, isDemo = false }: { items: PublicService[]; isDemo?: boolean }) {
  if (!items.length) return null;
  return <section id="services" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
    <h2 className="text-lg font-semibold">服务与报价{isDemo ? "（合成示例，不接受委托）" : ""}</h2>
    <p className="mt-2 text-xs text-slate-400">服务、价格、交付周期和档期由作者自述，未经平台核验。联系方式跳转到外部平台。</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">{items.map(s => <article key={s.id} className="rounded-xl border border-slate-700 p-4">
      <h3 className="font-semibold">{s.title}</h3><p className="my-3 whitespace-pre-wrap text-sm text-slate-300">{s.description}</p>
      <p className="text-emerald-300">{s.priceMinMinor === null ? "价格面议" : `${s.currency} ${(s.priceMinMinor / currencyScale(s.currency)).toLocaleString()}–${((s.priceMaxMinor ?? s.priceMinMinor) / currencyScale(s.currency)).toLocaleString()} / ${units[s.pricingUnit]}`}</p>
      <p className="mt-2 text-sm text-slate-400">{s.deliveryDaysMin !== null ? `交付 ${s.deliveryDaysMin}–${s.deliveryDaysMax} 天 · ` : ""}{availability[s.availability]}{s.availableFrom ? ` · 自 ${s.availableFrom.slice(0,10)}` : ""}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3"><ProvenanceBadge tier="SELF_REPORTED" source="作者填写" method="价格和交付条件未经平台核验" compact />
        {!isDemo && s.contactUrl && <a href={s.contactUrl} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-sm text-cyan-300 underline">{s.contactMethod === "X_DM" ? "通过 X 联系" : s.contactMethod === "GITHUB" ? "通过 GitHub 联系" : "联系作者"} ↗</a>}</div>
    </article>)}</div>
  </section>;
}
