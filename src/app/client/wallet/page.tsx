"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Lock, Smartphone } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useWallet } from "@/hooks/use-wallet";
import { useCurrency } from "@/lib/currency";
import { CurrencySwitch } from "@/components/worker/currency-switch";
import { TransactionList } from "@/components/worker/transaction-list";
import { PageHead, Panel } from "@/components/worker/ui";
import { Skeleton } from "@/components/page-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { PaystackInitiateResponse } from "@/lib/types";

const PRESETS = [500, 1000, 2000, 5000];
const MIN_DEPOSIT = 10;

export default function ClientWalletPage() {
  const { wallet, isLoading } = useWallet();
  const { fmt, currency } = useCurrency();
  const [amount, setAmount] = useState("1000");
  const [loading, setLoading] = useState(false);

  const value = Number(amount);
  const valid = Number.isFinite(value) && value >= MIN_DEPOSIT;

  async function deposit() {
    if (!valid) return toast.error(`Minimum deposit is KES ${MIN_DEPOSIT}`);
    setLoading(true);
    try {
      const res = await api.post<PaystackInitiateResponse>("/api/payouts/paystack/initiate/", {
        purpose: "client_deposit",
        amount_kes: amount,
      });
      window.location.href = res.data.authorization_url;
    } catch (err) {
      toast.error(extractError(err));
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHead
        eyebrow="Money"
        title="Wallet"
        description="Funds you add are held in escrow when you hire, and released only when you approve the work."
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-xl bg-[#14121C] p-6 text-white">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/50">Available balance</p>
            <CurrencySwitch tone="dark" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-4 h-11 w-56 bg-white/10" />
          ) : (
            <p className="mt-3 font-heading text-4xl font-semibold tabular-nums tracking-tight sm:text-[44px]">
              {fmt(wallet?.client?.available)}
            </p>
          )}
          <p className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-white/60">
            <Lock className="h-4 w-4" /> Escrow-protected. Workers are paid after you approve.
          </p>
        </section>

        <Panel title="Add funds" description="Pay with M-Pesa or card through Paystack.">
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className={cn(
                  "rounded-lg border py-2 text-center text-sm tabular-nums transition",
                  Number(amount) === p ? "border-primary bg-primary/5 font-semibold text-primary" : "hover:border-foreground/30",
                )}
              >
                {p.toLocaleString()}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="amount" className="text-[13px] font-medium">Amount (KES)</Label>
            <Input id="amount" type="number" inputMode="numeric" min={MIN_DEPOSIT} value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10 rounded-lg" />
            {currency !== "KES" && valid && <p className="text-xs tabular-nums text-muted-foreground">≈ {fmt(value)}</p>}
            {!valid && amount !== "" && <p className="text-xs text-destructive">Minimum deposit is KES {MIN_DEPOSIT}.</p>}
          </div>
          <Button onClick={deposit} disabled={loading || !valid} className="mt-4 h-10 w-full rounded-lg font-semibold">
            {loading ? "Redirecting to Paystack…" : valid ? `Deposit KES ${value.toLocaleString()}` : "Deposit"}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Smartphone className="h-3.5 w-3.5" /> Charged in KES
          </p>
        </Panel>
      </div>

      <Panel
        flush
        title="Recent activity"
        action={
          <Link href="/client/profile#transactions" className="text-xs font-medium text-primary hover:underline">
            View all
          </Link>
        }
      >
        <TransactionList limit={5} filters={false} />
      </Panel>
    </div>
  );
}