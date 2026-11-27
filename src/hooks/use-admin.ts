"use client";
import useSWR from "swr";
import { api } from "@/lib/api";

const fetcher = (url: string) => api.get(url).then((r) => r.data);

export interface DashboardMetrics {
  escrow_held_total: string;
  fees_earned_total: string;
  payouts_pending: string;
  payouts_available: string;
  active_jobs: number;
  open_disputes: number;
  fraud_flags_open: number;
  users: { workers: number; clients: number };
}

export interface RevenueMetrics {
  fees_by_month: { month: string; amount: string }[];
  pass_sales_lifetime: string;
  total_fees_lifetime: string;
}

export function useDashboard() {
  const { data, error, isLoading, mutate } = useSWR<DashboardMetrics>(
    "/api/admin/dashboard/",
    fetcher,
    { refreshInterval: 60000 },
  );
  return { data, error, isLoading, refresh: mutate };
}

export function useRevenue() {
  const { data, error, isLoading } = useSWR<RevenueMetrics>(
    "/api/admin/revenue/",
    fetcher,
  );
  return { data, error, isLoading };
}

export function useDisputeQueue() {
  const { data, error, isLoading, mutate } = useSWR<
    { count: number; results: any[] }
  >("/api/admin/queue/disputes/", fetcher);
  return { disputes: data?.results ?? [], error, isLoading, refresh: mutate };
}