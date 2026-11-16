"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { isAuthenticated } from "@/lib/auth";
import type { Notification } from "@/lib/types";

export function useNotifications() {
  const { data, error, isLoading, mutate } = useSWR<{
    unread_count: number;
    results: Notification[];
  }>(isAuthenticated() ? "/api/notifications/" : null, fetcher, { refreshInterval: 30000 });
  return {
    notifications: data?.results ?? [],
    unread: data?.unread_count ?? 0,
    error,
    isLoading,
    refresh: mutate,
  };
}