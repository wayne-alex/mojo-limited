"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { Withdrawal } from "@/lib/types";

export interface WalletResponse {
  pass?: { available: string };
  earnings?: { pending: string; available: string };
  client?: { available: string };
}

export function useWallet() {
  const { data, error, isLoading, mutate } = useSWR<WalletResponse>(
    "/api/payouts/wallet/",
    fetcher,
    { refreshInterval: 30000 },
  );
  return { wallet: data, error, isLoading, refresh: mutate };
}

/** Withdrawal history. Tolerates either a plain array or a paginated {results}. */
export function useWithdrawals() {
  const { data, error, mutate } = useSWR<Withdrawal[] | { results: Withdrawal[] }>(
    "/api/payouts/withdrawals/",
    fetcher,
    { shouldRetryOnError: false },
  );
  const withdrawals = Array.isArray(data) ? data : (data?.results ?? []);
  return { withdrawals, supported: !!data && !error, refresh: mutate };
}