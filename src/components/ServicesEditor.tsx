"use client";
import { useEffect, useState } from "react";
import { currencies, currencyScale, type ServiceInput } from "@/lib/services-input";
type EditableService = ServiceInput & { tagsText?: string };
const empty = (): EditableService => ({ title: "", description: "", tags: [], priceMinMinor: null, priceMaxMinor: null, currency: "USD", pricingUnit: "PER_PROJECT", deliveryDaysMin: null, deliveryDaysMax: null, availability: "AVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "", isPublic: true });
const inputClass = "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm";
export function ServicesEditor({onSaved}:{onSaved?:()=>Promise<void>} = {}) {
  const [items, setItems] = useState<EditableService[]>([]), [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  async function load() {
    const r = await fetch("/api/me/services"); if (!r.ok) throw Error("服务加载失败");
    const data = await r.json(); setItems(data.services.map((s: ServiceInput) => ({...Object.fromEntries(Object.keys(empty()).concat("id").map(k => [k, s[k as keyof ServiceInput]])),tagsText:s.tags.join(", ")}))); setLoaded(true);
  }
  useEffect(() => { load().catch(e => setMessage(e.message)); }, []);
  function patch(i: number, value: Partial<EditableService>) { setItems(rows => rows.map((s, n) => n === i ? { ...s, ...value } : s)); }
  async function save() {
    setBusy(true); setMessage("");
    try { const r = await fetch("/api/me/services", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(items.map(({tagsText,...s})=>({...s,tags:(tagsText??s.tags.join(",")).split(/[,，]/).map(v=>v.trim()).filter(Boolean)}))) }); const result = await r.json(); if (!r.ok) throw Error(result.error); await load(); await onSaved?.(); setMessage("服务已保存"); }
    catch (e) { setMessage(e instanceof Error ? e.message : "保存失败"); } finally { setBusy(false); }
  }
  return <section id="services-editor" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
    <h2 className="text-lg font-semibold">服务与报价</h2><p className="mt-2 text-sm text-slate-400">最多 10 条；只展示服务与联系方式，站内不接收询价或付款。价格均标为自述。全局关闭「展示服务」后，已公开的单项也不会显示。</p>
    <fieldset disabled={busy || !loaded} className="mt-4 space-y-5">{items.map((s, i) => <div key={s.id || i} className="space-y-3 rounded-xl border border-slate-700 p-4">
      <label className="block text-sm">服务标题<input aria-label={`服务 ${i+1} 标题`} className={inputClass} value={s.title} maxLength={80} onChange={e => patch(i, { title: e.target.value })} /></label>
      <label className="block text-sm">说明<textarea className={inputClass} value={s.description} maxLength={400} onChange={e => patch(i,{description:e.target.value})} /></label>
      <label className="block text-sm">标签（逗号分隔）<input className={inputClass} value={s.tagsText??s.tags.join(", ")} onChange={e => patch(i,{tagsText:e.target.value})} /></label>
      <div className="grid gap-3 sm:grid-cols-3"><label>币种<select className={inputClass} value={s.currency} onChange={e => patch(i,{currency:e.target.value as ServiceInput["currency"],priceMinMinor:null,priceMaxMinor:null})}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        {(["priceMinMinor","priceMaxMinor"] as const).map((k,n)=><label key={k}>{n ? "最高报价" : "最低报价"}<input type="number" min="0" step={1/currencyScale(s.currency)} className={inputClass} value={s[k]===null?"":s[k]!/currencyScale(s.currency)} onChange={e=>patch(i,{[k]:e.target.value===""?null:Math.round(Number(e.target.value)*currencyScale(s.currency))})} /></label>)}
        <label>计价方式<select className={inputClass} value={s.pricingUnit} onChange={e=>patch(i,{pricingUnit:e.target.value as ServiceInput["pricingUnit"]})}>{[["PER_PROJECT","项目"],["PER_TASK","任务"],["HOURLY","小时"],["FIXED","固定价"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        {(["deliveryDaysMin","deliveryDaysMax"] as const).map((k,n)=><label key={k}>{n ? "最晚交付（天）" : "最快交付（天）"}<input type="number" min="1" step="1" className={inputClass} value={s[k]??""} onChange={e=>patch(i,{[k]:e.target.value===""?null:Number(e.target.value)})} /></label>)}
        <label>档期<select className={inputClass} value={s.availability} onChange={e=>patch(i,{availability:e.target.value as ServiceInput["availability"]})}>{[["AVAILABLE","可接单"],["LIMITED","档期有限"],["UNAVAILABLE","暂不接单"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label>可开始日期<input type="date" className={inputClass} value={s.availableFrom?.slice(0,10)??""} onChange={e=>patch(i,{availableFrom:e.target.value?`${e.target.value}T00:00:00.000Z`:null})} /></label>
        <label>联系方式<select className={inputClass} value={s.contactMethod} onChange={e=>patch(i,{contactMethod:e.target.value as ServiceInput["contactMethod"]})}>{[["URL","公开链接"],["X_DM","X"],["GITHUB","GitHub"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div>
      <label className="block">联系链接（HTTPS）<input type="url" className={inputClass} value={s.contactUrl} onChange={e=>patch(i,{contactUrl:e.target.value})} /></label>
      <div className="flex justify-between"><label className="text-sm"><input type="checkbox" checked={s.isPublic} onChange={e=>patch(i,{isPublic:e.target.checked})} /> 公开此服务</label><button type="button" onClick={()=>setItems(rows=>rows.filter((_,n)=>n!==i))} className="text-sm text-red-300">移除此服务（保存后生效）</button></div>
    </div>)}
    <div className="flex gap-3"><button type="button" disabled={items.length>=10} className="rounded-lg border border-slate-700 px-4 py-2" onClick={()=>setItems(rows=>[...rows,empty()])}>添加服务</button><button type="button" onClick={save} className="rounded-lg bg-emerald-400 px-4 py-2 font-semibold text-slate-950">{busy?"保存中…":"保存服务"}</button></div></fieldset>
    <p role="status" className="mt-3 text-sm text-cyan-300">{message}</p>
  </section>;
}
