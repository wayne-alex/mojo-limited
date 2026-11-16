"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

export function useDashboard() {
  const { data, error, isLoading, mutate } = useSWR("/api/admin/dashboard/", fetcher, {
    refreshInterval: 60000,
  });
  return { data, error, isLoading, refresh: mutate };
}

export function useRevenue() {
  const { data, error, isLoading } = useSWR("/api/admin/revenue/", fetcher);
  return { data, error, isLoading };
}

export function useDisputeQueue() {
  const { data, error, isLoading, mutate } = useSWR<{ results: unknown[] }>(
    "/api/admin/queue/disputes/",
    fetcher,
  );
  return { disputes: data?.results ?? [], error, isLoading, refresh: mutate };
}