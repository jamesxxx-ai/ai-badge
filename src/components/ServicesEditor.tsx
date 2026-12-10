"use client";
import { useEffect, useState } from "react";
import { currencies, currencyScale, type ServiceInput } from "@/lib/services-input";
type EditableService = ServiceInput & { tagsText?: string };
const empty = (): EditableService => ({ title: "", description: "", tags: [], priceMinMinor: null, priceMaxMinor: null, currency: "USD", pricingUnit: "PER_PROJECT", deliveryDaysMin: null, deliveryDaysMax: null, availability: "AVAILABLE", availableFrom: null, contactMethod: "URL", contactUrl: "", isPublic: true });
const inputClass = "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm";
export function ServicesEditor({onSaved}:{onSaved?:()=>Promise<void>} = {}) {
  const [items, setItems] = useState<EditableService[]>([]), [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  async function load() {
    const r = await fetch("/api/me/services"); if (!r.ok) throw Error("Could not load services");
    const data = await r.json(); setItems(data.services.map((s: ServiceInput) => ({...Object.fromEntries(Object.keys(empty()).concat("id").map(k => [k, s[k as keyof ServiceInput]])),tagsText:s.tags.join(", ")}))); setLoaded(true);
  }
  useEffect(() => { load().catch(e => setMessage(e.message)); }, []);
  function patch(i: number, value: Partial<EditableService>) { setItems(rows => rows.map((s, n) => n === i ? { ...s, ...value } : s)); }
  async function save() {
    setBusy(true); setMessage("");
    try { const r = await fetch("/api/me/services", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(items.map(({tagsText,...s})=>({...s,tags:(tagsText??s.tags.join(",")).split(/[,，]/).map(v=>v.trim()).filter(Boolean)}))) }); const result = await r.json(); if (!r.ok) throw Error(result.error); await load(); await onSaved?.(); setMessage("Services saved"); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not save"); } finally { setBusy(false); }
  }
  return <section id="services-editor" className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
    <h2 className="text-lg font-semibold">Services & pricing</h2><p className="mt-2 text-sm text-slate-400">Up to 10 services. Here displays services and contact links; inquiries and payments happen elsewhere. Prices are self-reported. Turning off “Show services” hides every service.</p>
    <fieldset disabled={busy || !loaded} className="mt-4 space-y-5">{items.map((s, i) => <div key={s.id || i} className="space-y-3 rounded-xl border border-slate-700 p-4">
      <label className="block text-sm">Service title<input aria-label={`Service ${i+1} Title`} className={inputClass} value={s.title} maxLength={80} onChange={e => patch(i, { title: e.target.value })} /></label>
      <label className="block text-sm">Description<textarea className={inputClass} value={s.description} maxLength={400} onChange={e => patch(i,{description:e.target.value})} /></label>
      <label className="block text-sm">Tags (comma-separated)<input className={inputClass} value={s.tagsText??s.tags.join(", ")} onChange={e => patch(i,{tagsText:e.target.value})} /></label>
      <div className="grid gap-3 sm:grid-cols-3"><label>Currency<select className={inputClass} value={s.currency} onChange={e => patch(i,{currency:e.target.value as ServiceInput["currency"],priceMinMinor:null,priceMaxMinor:null})}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        {(["priceMinMinor","priceMaxMinor"] as const).map((k,n)=><label key={k}>{n ? "Maximum price" : "Minimum price"}<input type="number" min="0" step={1/currencyScale(s.currency)} className={inputClass} value={s[k]===null?"":s[k]!/currencyScale(s.currency)} onChange={e=>patch(i,{[k]:e.target.value===""?null:Math.round(Number(e.target.value)*currencyScale(s.currency))})} /></label>)}
        <label>Pricing unit<select className={inputClass} value={s.pricingUnit} onChange={e=>patch(i,{pricingUnit:e.target.value as ServiceInput["pricingUnit"]})}>{[["PER_PROJECT","Project"],["PER_TASK","Task"],["HOURLY","Hour"],["FIXED","Fixed price"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        {(["deliveryDaysMin","deliveryDaysMax"] as const).map((k,n)=><label key={k}>{n ? "Maximum delivery time (days)" : "Minimum delivery time (days)"}<input type="number" min="1" step="1" className={inputClass} value={s[k]??""} onChange={e=>patch(i,{[k]:e.target.value===""?null:Number(e.target.value)})} /></label>)}
        <label>Availability<select className={inputClass} value={s.availability} onChange={e=>patch(i,{availability:e.target.value as ServiceInput["availability"]})}>{[["AVAILABLE","Available"],["LIMITED","Limited availability"],["UNAVAILABLE","Unavailable"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label>Available from<input type="date" className={inputClass} value={s.availableFrom?.slice(0,10)??""} onChange={e=>patch(i,{availableFrom:e.target.value?`${e.target.value}T00:00:00.000Z`:null})} /></label>
        <label>Contact method<select className={inputClass} value={s.contactMethod} onChange={e=>patch(i,{contactMethod:e.target.value as ServiceInput["contactMethod"]})}>{[["URL","Public URL"],["X_DM","X"],["GITHUB","GitHub"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div>
      <label className="block">Contact URL (HTTPS)<input type="url" className={inputClass} value={s.contactUrl} onChange={e=>patch(i,{contactUrl:e.target.value})} /></label>
      <div className="flex justify-between"><label className="text-sm"><input type="checkbox" checked={s.isPublic} onChange={e=>patch(i,{isPublic:e.target.checked})} /> Make this service public</label><button type="button" onClick={()=>setItems(rows=>rows.filter((_,n)=>n!==i))} className="text-sm text-red-300">Remove service (takes effect when saved)</button></div>
    </div>)}
    <div className="flex gap-3"><button type="button" disabled={items.length>=10} className="rounded-lg border border-slate-700 px-4 py-2" onClick={()=>setItems(rows=>[...rows,empty()])}>Add service</button><button type="button" onClick={save} className="rounded-lg bg-emerald-400 px-4 py-2 font-semibold text-slate-950">{busy?"Saving…":"Save services"}</button></div></fieldset>
    <p role="status" className="mt-3 text-sm text-cyan-300">{message}</p>
  </section>;
}
