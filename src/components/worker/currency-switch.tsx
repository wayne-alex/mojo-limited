"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Check } from "lucide-react";
import { CURRENCIES, useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";

/**
 * Icon button that switches how money is shown: KES, USD or EUR.
 * Built with plain buttons (no dropdown library) so it behaves the same everywhere.
 */
export function CurrencySwitch({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { currency, setCurrency, rates } = useCurrency();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Currency: ${currency}. Change currency`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
          tone === "dark"
            ? "border-white/15 text-white/80 hover:bg-white/10"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <ArrowLeftRight className="h-3.5 w-3.5" />
        {currency}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          <p className="px-2 py-1.5 text-xs text-muted-foreground">Show amounts in</p>
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              type="button"
              role="menuitemradio"
              aria-checked={currency === c.code}
              onClick={() => {
                setCurrency(c.code);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm transition hover:bg-muted"
            >
              <span>
                <span className="font-semibold">{c.code}</span>
                <span className="ml-2 text-muted-foreground">{c.name}</span>
              </span>
              {currency === c.code && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
          <p className="mt-1 border-t px-2 py-2 text-[11px] leading-relaxed text-muted-foreground">
            Display only. 1 USD ≈ KES {rates.USD}, 1 EUR ≈ KES {rates.EUR}. Bids and payouts are always in KES.
          </p>
        </div>
      )}
    </div>
  );
}