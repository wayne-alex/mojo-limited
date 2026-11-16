"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Lock, Smartphone, Wallet } from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useWallet } from "@/hooks/use-wallet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Skeleton } from "@/components/page-kit";
import { money, moneyShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PaystackInitiateResponse } from "@/lib/types";

const PRESETS = [500, 1000, 2000, 5000];
const MIN_DEPOSIT = 10;

export default function ClientWalletPage() {
  const { wallet, isLoading } = useWallet();
  const [amount, setAmount] = useState("500");
  const [loading, setLoading] = useState(false);

  const value = Number(amount);
  const valid = Number.isFinite(value) && value >= MIN_DEPOSIT;

  async function deposit() {
    if (!valid) {
      toast.error(`Minimum deposit is KES ${MIN_DEPOSIT}`);
      return;
    }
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
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Wallet" description="Fund your wallet to hire workers. Payment is held safely until you approve the work." />

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#7A5CFF] via-[#6B4EFF] to-[#4A2FD8] p-7 text-white shadow-lg shadow-primary/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-center gap-2 text-sm text-white/75">
          <Wallet className="h-4 w-4" /> Available balance
        </div>
        {isLoading ? (
          <Skeleton className="mt-3 h-10 w-48 bg-white/20" />
        ) : (
          <p className="relative mt-2 text-4xl font-bold tracking-tight">{money(wallet?.client?.available)}</p>
        )}
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Add funds</h2>
        <p className="mt-1 text-sm text-muted-foreground">Pay with M-Pesa or card through Paystack.</p>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setAmount(String(p))}
              className={cn(
                "rounded-xl border py-2.5 text-sm font-medium transition",
                Number(amount) === p
                  ? "border-primary bg-primary/10 text-primary"
                  : "bg-background hover:border-primary/40",
              )}
            >
              {moneyShort(p)}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-1.5">
          <Label htmlFor="amount" className="text-[13px] font-medium">
            Or enter an amount (KES)
          </Label>
          <Input
            id="amount"
            type="number"
            inputMode="numeric"
            min={MIN_DEPOSIT}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-11 rounded-xl text-base"
          />
          {!valid && amount !== "" && (
            <p className="text-xs text-destructive">Minimum deposit is KES {MIN_DEPOSIT}.</p>
          )}
        </div>

        <Button
          onClick={deposit}
          disabled={loading || !valid}
          className="mt-5 h-12 w-full rounded-xl text-[15px] font-semibold"
        >
          {loading ? "Redirecting to Paystack…" : valid ? `Deposit ${moneyShort(value)}` : "Deposit"}
        </Button>

        <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" /> Secured by Paystack
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5" /> M-Pesa &amp; cards
          </span>
        </div>
      </div>
    </div>
  );
}