"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { currencies, currencyScale, type ServiceInput } from "@/lib/services-input";

type EditableService = ServiceInput & { tagsText?: string };

const empty = (): EditableService => ({
  title: "",
  description: "",
  tags: [],
  priceMinMinor: null,
  priceMaxMinor: null,
  currency: "USD",
  pricingUnit: "PER_PROJECT",
  deliveryDaysMin: null,
  deliveryDaysMax: null,
  availability: "AVAILABLE",
  availableFrom: null,
  contactMethod: "URL",
  contactUrl: "",
  isPublic: true,
});

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[rgba(17,21,19,0.12)] bg-white px-3 py-2 text-sm text-[#111513] outline-none transition focus:border-[#166534] focus:ring-2 focus:ring-[#10b981]/20";

export function ServicesEditor({
  onSaved,
}: {
  onSaved?: () => Promise<void>;
} = {}) {
  const [items, setItems] = useState<EditableService[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    const r = await fetch("/api/me/services");
    if (!r.ok) throw Error("Could not load services");
    const data = await r.json();
    setItems(
      data.services.map((s: ServiceInput) => ({
        ...Object.fromEntries(
          Object.keys(empty())
            .concat("id")
            .map((k) => [k, s[k as keyof ServiceInput]])
        ),
        tagsText: s.tags.join(", "),
      }))
    );
    setLoaded(true);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  function patch(i: number, value: Partial<EditableService>) {
    setItems((rows) => rows.map((s, n) => (n === i ? { ...s, ...value } : s)));
  }

  async function save() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const r = await fetch("/api/me/services", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          items.map(({ tagsText, ...s }) => ({
            ...s,
            tags: (tagsText ?? s.tags.join(","))
              .split(/[,，]/)
              .map((v) => v.trim())
              .filter(Boolean),
          }))
        ),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      await load();
      await onSaved?.();
      setMessage("Services saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="services-editor"
      className="scroll-mt-28 rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-[#111]">
            Services &amp; pricing
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-[#666]">
            Up to 10 services. Here displays services and contact links; inquiries
            and payments happen elsewhere. Prices are self-reported. Turning off
            “Show services” hides every service.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || !loaded || items.length >= 10}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#dcdcdc] bg-white px-3.5 py-2 text-xs font-medium text-[#222] transition hover:bg-[#f5f5f5] disabled:opacity-40"
            onClick={() => setItems((rows) => [...rows, empty()])}
          >
            <Plus className="h-3.5 w-3.5" /> Add service
          </button>
          <button
            type="button"
            disabled={busy || !loaded}
            onClick={save}
            className="btn black !min-h-[38px] !px-4 !py-2 !text-xs disabled:opacity-40"
          >
            {busy ? "Saving…" : "Save services"}
          </button>
        </div>
      </div>

      <fieldset disabled={busy || !loaded} className="mt-5 space-y-4">
        {items.length === 0 && loaded && (
          <div className="rounded-xl border border-dashed border-[#dcdcdc] bg-[#fafafa] px-5 py-7 text-center text-xs text-[#666]">
            No services listed yet. Add a service if you are open to consulting or collaboration.
          </div>
        )}

        {items.map((s, i) => (
          <div
            key={s.id || i}
            className="space-y-4 rounded-xl border border-[#e4e4e4] bg-[#fafafa] p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#e8e8e8] pb-3">
              <span className="text-xs font-semibold text-[#111]">
                Service {i + 1}
              </span>
              <div className="flex items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#333]">
                  <input
                    type="checkbox"
                    checked={s.isPublic}
                    onChange={(e) => patch(i, { isPublic: e.target.checked })}
                    className="h-4 w-4 accent-[#111]"
                  />
                  <span>Make public</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setItems((rows) => rows.filter((_, n) => n !== i))
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#a92f39] hover:bg-[#fdf2f2]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            <label className="block text-xs font-medium text-[#444]">
              Service title
              <input
                aria-label={`Service ${i + 1} Title`}
                className={inputClass}
                value={s.title}
                maxLength={80}
                placeholder="e.g. MCP integration review"
                onChange={(e) => patch(i, { title: e.target.value })}
              />
            </label>

            <label className="block text-xs font-medium text-[#444]">
              Description
              <textarea
                rows={2}
                className={inputClass}
                value={s.description}
                maxLength={400}
                placeholder="Describe scope, deliverables, and what you need from a collaborator."
                onChange={(e) => patch(i, { description: e.target.value })}
              />
            </label>

            <label className="block text-xs font-medium text-[#444]">
              Tags (comma-separated)
              <input
                className={inputClass}
                value={s.tagsText ?? s.tags.join(", ")}
                placeholder="MCP, Agents, Code Review"
                onChange={(e) => patch(i, { tagsText: e.target.value })}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-medium text-[#444]">
                Currency
                <select
                  className={inputClass}
                  value={s.currency}
                  onChange={(e) =>
                    patch(i, {
                      currency: e.target.value as ServiceInput["currency"],
                      priceMinMinor: null,
                      priceMaxMinor: null,
                    })
                  }
                >
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

              {(["priceMinMinor", "priceMaxMinor"] as const).map((k, n) => (
                <label key={k} className="block text-xs font-medium text-[#444]">
                  {n ? "Maximum price" : "Minimum price"}
                  <input
                    type="number"
                    min="0"
                    step={1 / currencyScale(s.currency)}
                    className={inputClass}
                    value={
                      s[k] === null ? "" : s[k]! / currencyScale(s.currency)
                    }
                    onChange={(e) =>
                      patch(i, {
                        [k]:
                          e.target.value === ""
                            ? null
                            : Math.round(
                                Number(e.target.value) *
                                  currencyScale(s.currency)
                              ),
                      })
                    }
                  />
                </label>
              ))}

              <label className="block text-xs font-medium text-[#444]">
                Pricing unit
                <select
                  className={inputClass}
                  value={s.pricingUnit}
                  onChange={(e) =>
                    patch(i, {
                      pricingUnit: e.target.value as ServiceInput["pricingUnit"],
                    })
                  }
                >
                  {[
                    ["PER_PROJECT", "Project"],
                    ["PER_TASK", "Task"],
                    ["HOURLY", "Hour"],
                    ["FIXED", "Fixed price"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              {(["deliveryDaysMin", "deliveryDaysMax"] as const).map((k, n) => (
                <label key={k} className="block text-xs font-medium text-[#444]">
                  {n
                    ? "Maximum delivery time (days)"
                    : "Minimum delivery time (days)"}
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className={inputClass}
                    value={s[k] ?? ""}
                    onChange={(e) =>
                      patch(i, {
                        [k]:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </label>
              ))}

              <label className="block text-xs font-medium text-[#444]">
                Availability
                <select
                  className={inputClass}
                  value={s.availability}
                  onChange={(e) =>
                    patch(i, {
                      availability: e.target
                        .value as ServiceInput["availability"],
                    })
                  }
                >
                  {[
                    ["AVAILABLE", "Available"],
                    ["LIMITED", "Limited availability"],
                    ["UNAVAILABLE", "Unavailable"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-[#444]">
                Available from
                <input
                  type="date"
                  className={inputClass}
                  value={s.availableFrom?.slice(0, 10) ?? ""}
                  onChange={(e) =>
                    patch(i, {
                      availableFrom: e.target.value
                        ? `${e.target.value}T00:00:00.000Z`
                        : null,
                    })
                  }
                />
              </label>

              <label className="block text-xs font-medium text-[#444]">
                Contact method
                <select
                  className={inputClass}
                  value={s.contactMethod}
                  onChange={(e) =>
                    patch(i, {
                      contactMethod: e.target
                        .value as ServiceInput["contactMethod"],
                    })
                  }
                >
                  {[
                    ["URL", "Public URL"],
                    ["X_DM", "X"],
                    ["GITHUB", "GitHub"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-[#444]">
              Contact URL (HTTPS)
              <input
                type="url"
                className={inputClass}
                value={s.contactUrl}
                placeholder="https://..."
                onChange={(e) => patch(i, { contactUrl: e.target.value })}
              />
            </label>
          </div>
        ))}
      </fieldset>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[#efd1d4] bg-[#fdf2f2] p-3 text-xs text-[#a92f39]"
        >
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-3 text-xs font-medium text-[#2d5d41]">
          {message}
        </p>
      )}
    </section>
  );
}
