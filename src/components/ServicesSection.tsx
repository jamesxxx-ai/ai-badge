import { ProvenanceBadge } from "./ProvenanceBadge";
import { currencyScale, type PublicService } from "@/lib/services-input";
const units = { FIXED: "固定价", HOURLY: "小时", PER_TASK: "任务", PER_PROJECT: "项目" };
const availability = { AVAILABLE: "可接单", LIMITED: "档期有限", UNAVAILABLE: "暂不接单" };
export function ServicesSection({ items, isDemo = false, layout = "card" }: { items: PublicService[]; isDemo?: boolean; layout?: "card" | "portfolio" }) {
  if (!items.length) return null;
  if (layout === "portfolio") return <section id="services" className="scroll-mt-36">
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-xl font-semibold text-white">服务与报价 <span className="ml-1 text-sm font-normal text-slate-500">{items.length}</span></h2><span className="text-xs text-slate-400">{isDemo ? "合成示例，不接受委托" : "由作者自述，未经平台核验"}</span></div>
    <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">{items.map(s => <article id={`service-${s.id}`} key={s.id} className="grid scroll-mt-36 gap-5 p-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:gap-8 sm:p-6">
      <div className="min-w-0"><h3 className="break-words text-base font-semibold text-white">{s.title}</h3><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">{s.description}</p><div className="mt-3"><ProvenanceBadge tier="SELF_REPORTED" source="作者填写" method="价格和交付条件未经平台核验" compact /></div></div>
      <div className="border-t border-slate-800 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0"><p className="text-base font-semibold text-white">{s.priceMinMinor === null ? "价格面议" : `${s.currency} ${(s.priceMinMinor / currencyScale(s.currency)).toLocaleString()}–${((s.priceMaxMinor ?? s.priceMinMinor) / currencyScale(s.currency)).toLocaleString()}`}</p>{s.priceMinMinor !== null && <p className="mt-1 text-xs text-slate-500">/ {units[s.pricingUnit]}</p>}<p className="mt-3 text-xs leading-6 text-slate-400">{s.deliveryDaysMin !== null ? `交付 ${s.deliveryDaysMin}–${s.deliveryDaysMax} 天 · ` : ""}{availability[s.availability]}{s.availableFrom ? ` · 自 ${s.availableFrom.slice(0,10)}` : ""}</p>
        {!isDemo && s.contactUrl && <a href={s.contactUrl} target="_blank" rel="noopener noreferrer nofollow ugc" className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 hover:bg-slate-800">{s.contactMethod === "X_DM" ? "通过 X 联系" : s.contactMethod === "GITHUB" ? "通过 GitHub 联系" : "联系作者"} ↗</a>}
      </div>
    </article>)}</div>
    <p className="mt-3 text-xs leading-6 text-slate-500">服务、价格、交付周期和档期由作者自述，未经平台核验。联系方式跳转到外部平台。</p>
  </section>;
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
