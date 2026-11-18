"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { ENDPOINTS, USE_MOCKS } from "@/lib/endpoints";
import { MOCK_TRANSACTIONS, type Transaction } from "@/lib/transactions";

export function useTransactions() {
  const { data, error, isLoading, mutate } = useSWR<Transaction[] | { results: Transaction[] }>(
    USE_MOCKS ? null : ENDPOINTS.transactions,
    fetcher,
    { shouldRetryOnError: false },
  );
  if (USE_MOCKS) return { transactions: MOCK_TRANSACTIONS, isLoading: false, available: true, refresh: mutate };
  const list = Array.isArray(data) ? data : (data?.results ?? []);
  return { transactions: list, isLoading, available: !!data && !error, refresh: mutate };
}