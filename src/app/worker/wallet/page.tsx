"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowUpRight, Clock, Lock } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useWallet } from "@/hooks/use-wallet";
import { useAuth } from "@/providers/auth-provider";
import { useCurrency } from "@/lib/currency";
import { normalizePhone } from "@/lib/phone";
import { passes as fmtPasses } from "@/lib/format";
import { CurrencySwitch } from "@/components/worker/currency-switch";
import { TransactionList } from "@/components/worker/transaction-list";
import { Eyebrow, PageHead, Panel } from "@/components/worker/ui";
import { Skeleton } from "@/components/page-kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { PaystackInitiateResponse } from "@/lib/types";

const PASS_PRICE = 10;
const PRESETS = [10, 25, 50, 100];

export default function WorkerWalletPage() {
  const { user } = useAuth();
  const { wallet, isLoading, refresh } = useWallet();
  const { fmt, currency } = useCurrency();

  const [passes, setPasses] = useState("10");
  const [amount, setAmount] = useState("");
  const [mpesaEdit, setMpesaEdit] = useState<string | null>(null);
  const [loading, setLoading] = useState<"buy" | "withdraw" | null>(null);

  const mpesa = mpesaEdit ?? user?.worker_profile?.mpesa_number ?? "";
  const passCount = parseInt(passes, 10) || 0;
  const available = Number.parseFloat(wallet?.earnings?.available ?? "0") || 0;
  const withdrawAmount = Number(amount);
  const overLimit = withdrawAmount > available;
  const canWithdraw = withdrawAmount >= 1 && !overLimit && mpesa.trim().length > 0;

  async function buyPasses() {
    if (passCount < 1) return toast.error("Enter at least 1 pass");
    setLoading("buy");
    try {
      const res = await api.post<PaystackInitiateResponse>("/api/payouts/paystack/initiate/", {
        purpose: "pass_purchase",
        pass_count: passCount,
      });
      window.location.href = res.data.authorization_url;
    } catch (err) {
      toast.error(extractError(err));
      setLoading(null);
    }
  }

  async function withdraw() {
    setLoading("withdraw");
    try {
      await api.post("/api/payouts/withdrawals/", { amount, mpesa_number: normalizePhone(mpesa) });
      toast.success("Withdrawal requested");
      setAmount("");
      refresh();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-8">
      <PageHead eyebrow="Money" title="Wallet" description="Your earnings, passes and payouts." />

      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        {/* Earnings */}
        <section className="rounded-xl bg-[#14121C] p-6 text-white">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/50">Available earnings</p>
            <CurrencySwitch tone="dark" />
          </div>
          {isLoading ? (
            <Skeleton className="mt-4 h-11 w-56 bg-white/10" />
          ) : (
            <p className="mt-3 font-heading text-4xl font-semibold tabular-nums tracking-tight sm:text-[44px]">
              {fmt(wallet?.earnings?.available)}
            </p>
          )}
          <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-white/60">
            <Clock className="h-4 w-4" />
            <span className="tabular-nums">{fmt(wallet?.earnings?.pending)}</span> pending, released after a 48h hold
          </div>
        </section>

        {/* Passes */}
        <section className="rounded-xl border bg-card p-6">
          <Eyebrow>Passes</Eyebrow>
          {isLoading ? (
            <Skeleton className="mt-4 h-11 w-24" />
          ) : (
            <p className="mt-3 font-heading text-4xl font-semibold tabular-nums tracking-tight sm:text-[44px]">
              {fmtPasses(wallet?.pass?.available)}
            </p>
          )}
          <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">Each bid costs 1 to 5 passes depending on the job budget.</p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Buy passes */}
        <Panel title="Buy passes" description={`KES ${PASS_PRICE} per pass. Paid securely with Paystack.`}>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPasses(String(p))}
                className={cn(
                  "rounded-lg border py-2 text-center text-sm transition",
                  passCount === p ? "border-primary bg-primary/5 font-semibold text-primary" : "hover:border-foreground/30",
                )}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="passes" className="text-[13px] font-medium">Number of passes</Label>
            <Input id="passes" type="number" inputMode="numeric" min="1" max="500" value={passes} onChange={(e) => setPasses(e.target.value)} className="h-10 rounded-lg" />
          </div>
          <div className="mt-4 flex items-baseline justify-between border-t pt-4 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-semibold tabular-nums">
              KES {(passCount * PASS_PRICE).toLocaleString()}
              {currency !== "KES" && <span className="ml-2 font-normal text-muted-foreground">≈ {fmt(passCount * PASS_PRICE)}</span>}
            </span>
          </div>
          <Button onClick={buyPasses} disabled={loading === "buy" || passCount < 1} className="mt-4 h-10 w-full rounded-lg font-semibold">
            {loading === "buy" ? "Redirecting…" : `Buy ${passCount} passes`}
          </Button>
        </Panel>

        {/* Withdraw */}
        <Panel title="Withdraw to M-Pesa" description="Complete KYC (ID and M-Pesa number) in your profile first.">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="amount" className="text-[13px] font-medium">Amount (KES)</Label>
                {available > 0 && (
                  <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setAmount(String(Math.floor(available)))}>
                    Withdraw all
                  </button>
                )}
              </div>
              <Input id="amount" type="number" inputMode="numeric" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10 rounded-lg" />
              {currency !== "KES" && withdrawAmount > 0 && <p className="text-xs tabular-nums text-muted-foreground">≈ {fmt(withdrawAmount)}</p>}
              {overLimit && <p className="text-xs text-destructive">More than your available earnings.</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mpesa" className="text-[13px] font-medium">M-Pesa number</Label>
              <Input id="mpesa" type="tel" value={mpesa} onChange={(e) => setMpesaEdit(e.target.value)} placeholder="07XX XXX XXX" className="h-10 rounded-lg" />
              {!mpesa && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="h-3 w-3" /> Add it in your <Link href="/worker/profile#payouts" className="text-primary hover:underline">profile</Link>.
                </p>
              )}
            </div>
            <Button onClick={withdraw} disabled={loading === "withdraw" || !canWithdraw} className="h-10 w-full rounded-lg font-semibold">
              <ArrowUpRight className="mr-1.5 h-4 w-4" />
              {loading === "withdraw" ? "Requesting…" : "Request withdrawal"}
            </Button>
          </div>
        </Panel>
      </div>

      <Panel
        flush
        title="Recent activity"
        action={
          <Link href="/worker/profile#transactions" className="text-xs font-medium text-primary hover:underline">
            View all
          </Link>
        }
      >
        <TransactionList limit={5} filters={false} />
      </Panel>
    </div>
  );
}