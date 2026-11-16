"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowUpRight, Clock, Lock, Ticket, Wallet } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useWallet, useWithdrawals } from "@/hooks/use-wallet";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Pill, Skeleton } from "@/components/page-kit";
import { WITHDRAWAL_STATUS } from "@/lib/constants";
import { money, moneyShort, timeAgo } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { PaystackInitiateResponse } from "@/lib/types";

const PASS_PRICE = 10;
const PASS_PRESETS = [10, 25, 50, 100];

export default function WorkerWalletPage() {
  const { user } = useAuth();
  const { wallet, isLoading, refresh } = useWallet();
  const { withdrawals, supported, refresh: refreshWithdrawals } = useWithdrawals();

  const [passes, setPasses] = useState("10");
  const [amount, setAmount] = useState("");
  const [mpesa, setMpesa] = useState("");
  const [loading, setLoading] = useState<"buy" | "withdraw" | null>(null);

  // The user object loads async, so prefill once it arrives.
  useEffect(() => {
    if (!mpesa && user?.worker_profile?.mpesa_number) setMpesa(user.worker_profile.mpesa_number);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
      refreshWithdrawals();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Wallet" description="Buy passes to bid on jobs and cash out your earnings." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#7A5CFF] via-[#6B4EFF] to-[#4A2FD8] p-6 text-white shadow-lg shadow-primary/20">
          <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-xl" />
          <p className="relative flex items-center gap-2 text-sm text-white/75">
            <Wallet className="h-4 w-4" /> Available earnings
          </p>
          {isLoading ? (
            <Skeleton className="mt-3 h-9 w-40 bg-white/20" />
          ) : (
            <p className="relative mt-2 text-3xl font-bold tracking-tight">{money(wallet?.earnings?.available)}</p>
          )}
          <p className="relative mt-2 flex items-center gap-1.5 text-xs text-white/70">
            <Clock className="h-3.5 w-3.5" /> {money(wallet?.earnings?.pending)} pending (48h hold)
          </p>
        </div>

        <div className="rounded-3xl border bg-card p-6 shadow-sm">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Ticket className="h-4 w-4 text-primary" /> Pass balance
          </p>
          {isLoading ? (
            <Skeleton className="mt-3 h-9 w-24" />
          ) : (
            <p className="mt-2 text-3xl font-bold tracking-tight">{wallet?.pass?.available ?? "0"}</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Each bid costs 1–5 passes depending on the job budget.</p>
        </div>
      </div>

      {/* Buy passes */}
      <section className="rounded-2xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Buy passes</h2>
        <p className="text-sm text-muted-foreground">KES {PASS_PRICE} per pass</p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PASS_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPasses(String(p))}
              className={cn(
                "rounded-xl border py-2.5 text-sm transition",
                passCount === p ? "border-primary bg-primary/10 font-semibold text-primary" : "bg-background hover:border-primary/40",
              )}
            >
              {p} passes
              <span className="block text-[11px] font-normal text-muted-foreground">KES {p * PASS_PRICE}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="passes" className="text-[13px] font-medium">
            Or enter a number
          </Label>
          <Input
            id="passes"
            type="number"
            inputMode="numeric"
            min="1"
            max="500"
            value={passes}
            onChange={(e) => setPasses(e.target.value)}
            className="h-11 rounded-xl"
          />
        </div>

        <Button onClick={buyPasses} disabled={loading === "buy" || passCount < 1} className="mt-5 h-12 w-full rounded-xl text-[15px] font-semibold">
          {loading === "buy" ? "Redirecting to Paystack…" : `Buy ${passCount} for ${moneyShort(passCount * PASS_PRICE)}`}
        </Button>
      </section>

      {/* Withdraw */}
      <section className="rounded-2xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Withdraw to M-Pesa</h2>
        <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> You must complete KYC (ID + M-Pesa number) before withdrawing.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="amount" className="text-[13px] font-medium">
                Amount (KES)
              </Label>
              {available > 0 && (
                <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setAmount(String(Math.floor(available)))}>
                  Max
                </button>
              )}
            </div>
            <Input id="amount" type="number" inputMode="numeric" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-11 rounded-xl" />
            {overLimit && <p className="text-xs text-destructive">That&apos;s more than your available earnings.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mpesa" className="text-[13px] font-medium">
              M-Pesa number
            </Label>
            <Input id="mpesa" type="tel" value={mpesa} onChange={(e) => setMpesa(e.target.value)} placeholder="07XX XXX XXX" className="h-11 rounded-xl" />
          </div>
        </div>

        <Button onClick={withdraw} disabled={loading === "withdraw" || !canWithdraw} className="mt-5 h-12 w-full rounded-xl text-[15px] font-semibold">
          <ArrowUpRight className="mr-1.5 h-4 w-4" />
          {loading === "withdraw" ? "Requesting…" : "Request withdrawal"}
        </Button>
      </section>

      {/* History (only if the API exposes it) */}
      {supported && withdrawals.length > 0 && (
        <section className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Recent withdrawals</h2>
          <ul className="mt-3 divide-y">
            {withdrawals.slice(0, 8).map((w) => {
              const s = WITHDRAWAL_STATUS[w.status] ?? { label: w.status, tone: "neutral" as const };
              return (
                <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold">{money(w.amount)}</p>
                    <p className="text-xs text-muted-foreground">
                      {timeAgo(w.requested_at)}
                      {w.mpesa_receipt && ` · ${w.mpesa_receipt}`}
                    </p>
                  </div>
                  <Pill tone={s.tone}>{s.label}</Pill>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}