"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type Currency = "KES" | "USD" | "EUR";

export const CURRENCIES: { code: Currency; name: string; symbol: string }[] = [
  { code: "KES", name: "Kenyan shilling", symbol: "KSh" },
  { code: "USD", name: "US dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
];

/**
 * Indicative rates: how many KES one unit of each currency is worth.
 * TODO(backend): load live rates and pass them to <CurrencyProvider rates={...} />.
 */
export const FALLBACK_RATES: Record<Currency, number> = { KES: 1, USD: 129, EUR: 140 };

const DEFAULT_KEY = "mojo.currency.default";
const SESSION_KEY = "mojo.currency";

const isCurrency = (v: unknown): v is Currency => v === "KES" || v === "USD" || v === "EUR";

interface CurrencyCtx {
  currency: Currency;
  defaultCurrency: Currency;
  rates: Record<Currency, number>;
  /** Switch what's shown right now (this browser session only). */
  setCurrency: (c: Currency) => void;
  /** Save the preferred currency and switch to it. */
  setDefaultCurrency: (c: Currency) => void;
  /** Format an amount given in KES (the currency everything is stored in). */
  fmt: (amountKes: string | number | null | undefined, as?: Currency) => string;
}

const Ctx = createContext<CurrencyCtx | null>(null);

export function CurrencyProvider({
  children,
  rates = FALLBACK_RATES,
}: {
  children: ReactNode;
  rates?: Record<Currency, number>;
}) {
  const [currency, setCurrencyState] = useState<Currency>("KES");
  const [defaultCurrency, setDefaultState] = useState<Currency>("KES");

  useEffect(() => {
    try {
      // TODO(backend): read the default from the user's profile instead of localStorage.
      const d = localStorage.getItem(DEFAULT_KEY);
      const s = sessionStorage.getItem(SESSION_KEY);
      const def = isCurrency(d) ? d : "KES";
      setDefaultState(def);
      setCurrencyState(isCurrency(s) ? s : def);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    try {
      sessionStorage.setItem(SESSION_KEY, c);
    } catch {}
  }, []);

  const setDefaultCurrency = useCallback((c: Currency) => {
    setDefaultState(c);
    setCurrencyState(c);
    try {
      localStorage.setItem(DEFAULT_KEY, c);
      sessionStorage.setItem(SESSION_KEY, c);
    } catch {}
    // TODO(backend): PATCH the profile with { default_currency: c }.
  }, []);

  const fmt = useCallback<CurrencyCtx["fmt"]>(
    (value, as = currency) => {
      const n = typeof value === "string" ? parseFloat(value) : value;
      const kes = n === null || n === undefined || Number.isNaN(n) ? 0 : n;
      const num = (kes / rates[as]).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return as === "KES" ? `KES ${num}` : as === "USD" ? `$${num}` : `€${num}`;
    },
    [currency, rates],
  );

  const value = useMemo(
    () => ({ currency, defaultCurrency, rates, setCurrency, setDefaultCurrency, fmt }),
    [currency, defaultCurrency, rates, setCurrency, setDefaultCurrency, fmt],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCurrency() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCurrency must be used inside <CurrencyProvider>");
  return ctx;
}

export function Money({ value, className }: { value: string | number | null | undefined; className?: string }) {
  const { fmt } = useCurrency();
  return <span className={cn("tabular-nums", className)}>{fmt(value)}</span>;
}