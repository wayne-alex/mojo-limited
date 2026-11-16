"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { JobFeedRow, JobDetail, Job, BidWithBreakdown } from "@/lib/types";

export function useFeed() {
  const { data, error, isLoading, mutate } = useSWR<{ count: number; results: JobFeedRow[] }>(
    "/api/jobs/feed/",
    fetcher,
  );
  return { jobs: data?.results ?? [], count: data?.count ?? 0, error, isLoading, mutate };
}

export function useJob(id?: string) {
  const { data, error, isLoading, mutate } = useSWR<JobDetail>(
    id ? `/api/jobs/${id}/` : null,
    fetcher,
  );
  return { job: data, error, isLoading, mutate };
}

export function useMyJobs() {
  const { data, error, isLoading, mutate } = useSWR<{ count: number; results: Job[] }>(
    "/api/jobs/my/",
    fetcher,
  );
  return { jobs: data?.results ?? [], count: data?.count ?? 0, error, isLoading, mutate };
}

/** Top bids + recommendation for a client's open job. Pass enabled=false to skip fetching. */
export function useTopBids(id: string | undefined, enabled: boolean) {
  const { data, error, isLoading, mutate } = useSWR<{
    top: BidWithBreakdown[];
    recommended: BidWithBreakdown | null;
  }>(id && enabled ? `/api/jobs/${id}/top-bids/` : null, fetcher, { refreshInterval: 30000 });
  return { top: data?.top ?? [], recommended: data?.recommended ?? null, error, isLoading, mutate };
}