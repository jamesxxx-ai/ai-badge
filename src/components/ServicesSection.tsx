import { ProvenanceBadge } from "./ProvenanceBadge";
import { SpotlightCard } from "./MotionPrimitives";
import { currencyScale, type PublicService } from "@/lib/services-input";

const units = {
  FIXED: "Fixed price",
  HOURLY: "Hour",
  PER_TASK: "Task",
  PER_PROJECT: "Project",
};

const availability = {
  AVAILABLE: "Available",
  LIMITED: "Limited availability",
  UNAVAILABLE: "Unavailable",
};

const availabilityTone: Record<PublicService["availability"], string> = {
  AVAILABLE: "border-[#bddcc9] bg-[#e6f4ec] text-[#166534]",
  LIMITED: "border-[#ead9b7] bg-[#fcf8ee] text-[#855814]",
  UNAVAILABLE: "border-[rgba(17,21,19,0.12)] bg-[#f2f1ec] text-[#5c635f]",
};

export function ServicesSection({
  items,
  isDemo = false,
  layout = "card",
}: {
  items: PublicService[];
  isDemo?: boolean;
  layout?: "card" | "portfolio";
}) {
  if (!items.length) return null;

  if (layout === "portfolio") {
    return (
      <section id="services" className="scroll-mt-36">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">COLLABORATE</p>
            <h2 className="text-[34px] font-semibold text-[#111513]">
              Services &amp; pricing{" "}
              <span className="mono ml-1 rounded-full bg-[#eceae3] px-2.5 py-0.5 text-xs font-normal text-[#4d5450]">
                {items.length}
              </span>
            </h2>
          </div>
          <span className="text-xs text-[#5c635f]">
            {isDemo
              ? "Synthetic example · Not accepting commissions"
              : "Self-reported · Not independently verified"}
          </span>
        </div>

        <div className="space-y-4">
          {items.map((s) => (
            <SpotlightCard
              as="article"
              id={`service-${s.id}`}
              key={s.id}
              className="grid scroll-mt-36 gap-5 rounded-2xl p-5 sm:grid-cols-[minmax(0,1fr)_240px] sm:gap-8 sm:p-7"
            >
              <div className="min-w-0">
                <h3 className="break-words text-xl font-semibold text-[#111513]">
                  {s.title}
                </h3>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#4d5450]">
                  {s.description}
                </p>
                {s.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {s.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#f2f1ec] px-2.5 py-0.5 text-[11px] font-medium text-[#37403b]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <ProvenanceBadge
                    tier="SELF_REPORTED"
                    source="Author-declared"
                    method="Prices and delivery terms are not independently verified"
                    compact
                  />
                </div>
              </div>

              <div className="flex flex-col justify-between border-t border-[rgba(17,21,19,0.08)] pt-4 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
                <div>
                  <p className="text-xl font-semibold tabular-nums text-[#111513]">
                    {s.priceMinMinor === null
                      ? "Let’s discuss"
                      : `${s.currency} ${(
                          s.priceMinMinor / currencyScale(s.currency)
                        ).toLocaleString()}–${(
                          (s.priceMaxMinor ?? s.priceMinMinor) /
                          currencyScale(s.currency)
                        ).toLocaleString()}`}
                  </p>
                  {s.priceMinMinor !== null && (
                    <p className="mt-0.5 text-xs text-[#5c635f]">
                      / {units[s.pricingUnit]}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${availabilityTone[s.availability]}`}
                    >
                      {s.availability === "AVAILABLE" && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-[#10b981]"
                          aria-hidden="true"
                        />
                      )}
                      {availability[s.availability]}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-5 text-[#5c635f]">
                    {s.deliveryDaysMin !== null
                      ? `Delivery ${s.deliveryDaysMin}–${s.deliveryDaysMax} days`
                      : "Delivery timeline by agreement"}
                    {s.availableFrom
                      ? ` · From ${s.availableFrom.slice(0, 10)}`
                      : ""}
                  </p>
                </div>

                {!isDemo && s.contactUrl && (
                  <a
                    href={s.contactUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="btn black mt-4 w-fit !min-h-[40px] !px-4 !py-2 !text-xs"
                  >
                    {s.contactMethod === "X_DM"
                      ? "Contact on X"
                      : s.contactMethod === "GITHUB"
                      ? "Contact on GitHub"
                      : "Contact the author"}{" "}
                    <span aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </SpotlightCard>
          ))}
        </div>

        <p className="mt-3 text-xs leading-6 text-[#5c635f]">
          Services, prices, timelines, and availability are self-reported and
          unverified. Contact links open an external platform.
        </p>
      </section>
    );
  }

  return (
    <section
      id="services"
      className="rounded-2xl border border-[rgba(17,21,19,0.085)] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(17,21,19,0.06)] sm:p-6"
    >
      <h2 className="text-lg font-semibold text-[#111513]">
        Services &amp; pricing{" "}
        {isDemo ? "(Synthetic example · Not accepting commissions)" : ""}
      </h2>
      <p className="mt-2 text-xs text-[#5c635f]">
        Services, prices, timelines, and availability are self-reported and
        unverified. Contact links open an external platform.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {items.map((s) => (
          <article
            key={s.id}
            className="rounded-xl border border-[rgba(17,21,19,0.08)] bg-[#f6f5f1] p-4"
          >
            <h3 className="font-semibold text-[#111513]">{s.title}</h3>
            <p className="my-2.5 whitespace-pre-wrap text-sm text-[#4d5450]">
              {s.description}
            </p>
            <p className="font-semibold tabular-nums text-[#111513]">
              {s.priceMinMinor === null
                ? "Let’s discuss"
                : `${s.currency} ${(
                    s.priceMinMinor / currencyScale(s.currency)
                  ).toLocaleString()}–${(
                    (s.priceMaxMinor ?? s.priceMinMinor) /
                    currencyScale(s.currency)
                  ).toLocaleString()} / ${units[s.pricingUnit]}`}
            </p>
            <p className="mt-2 text-xs text-[#5c635f]">
              {s.deliveryDaysMin !== null
                ? `Delivery ${s.deliveryDaysMin}–${s.deliveryDaysMax} days · `
                : ""}
              {availability[s.availability]}
              {s.availableFrom ? ` · From ${s.availableFrom.slice(0, 10)}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ProvenanceBadge
                tier="SELF_REPORTED"
                source="Author-declared"
                method="Prices and delivery terms are not independently verified"
                compact
              />
              {!isDemo && s.contactUrl && (
                <a
                  href={s.contactUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className="text-xs font-medium text-[#166534] underline underline-offset-4 hover:text-[#111513]"
                >
                  {s.contactMethod === "X_DM"
                    ? "Contact on X"
                    : s.contactMethod === "GITHUB"
                    ? "Contact on GitHub"
                    : "Contact the author"}{" "}
                  ↗
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
