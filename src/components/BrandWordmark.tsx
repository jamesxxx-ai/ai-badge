import { BRAND_NAME } from "@/lib/brand";

export function BrandWordmark({ className = "" }: { className?: string }) {
  return <span className={`inline-flex items-baseline text-[28px] font-semibold leading-none tracking-[-0.065em] text-white ${className}`}>
    {BRAND_NAME}<span aria-hidden="true" className="ml-0.5 text-emerald-300">.</span>
  </span>;
}
