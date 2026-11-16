"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, CalendarClock } from "lucide-react";
import { useMyJobs } from "@/hooks/use-jobs";
import { Button } from "@/components/ui/button";
import { EmptyState, JobStatusBadge, PageHeader, Skeleton } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import { deadlineText, money } from "@/lib/format";
import type { JobStatus } from "@/lib/types";

type Tab = "all" | "bidding" | "active" | "submitted" | "done";

const GROUPS: Record<Exclude<Tab, "all">, JobStatus[]> = {
  bidding: ["open"],
  active: ["bid_accepted", "in_progress"],
  submitted: ["delivered", "disputed"],
  done: ["completed"],
};

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "bidding", label: "Bidding" },
  { id: "active", label: "In progress" },
  { id: "submitted", label: "Submitted" },
  { id: "done", label: "Completed" },
];

export default function MyJobsPage() {
  const { jobs, isLoading } = useMyJobs();
  const [tab, setTab] = useState<Tab>("all");

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: jobs.length, bidding: 0, active: 0, submitted: 0, done: 0 };
    for (const j of jobs)
      (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).forEach((k) => {
        if (GROUPS[k].includes(j.status)) c[k]++;
      });
    return c;
  }, [jobs]);

  const visible = jobs.filter((j) => tab === "all" || GROUPS[tab].includes(j.status));

  return (
    <div className="space-y-6">
      <PageHeader title="My jobs" description="Track your bids, active work and finished jobs." />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs yet"
          text="Jobs you bid on will show up here so you can track them."
          action={
            <Link href="/worker/dashboard">
              <Button className="rounded-xl">Find work</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition",
                  tab === t.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {t.label}
                <span className={cn("rounded-full px-1.5 text-xs", tab === t.id ? "bg-white/20" : "bg-muted")}>
                  {counts[t.id]}
                </span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing in this category.</p>
          ) : (
            <div className="grid gap-3">
              {visible.map((job) => (
                <Link
                  key={job.id}
                  href={`/worker/jobs/${job.id}`}
                  className="group block rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold group-hover:text-primary">{job.title}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">by {job.client_username}</p>
                    </div>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                        {job.agreed_price ? "Agreed price" : "Budget"}
                      </p>
                      <p className="text-sm font-semibold">
                        {job.agreed_price ? money(job.agreed_price) : `${money(job.budget_min)} – ${money(job.budget_max)}`}
                      </p>
                    </div>
                    <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarClock className="h-3.5 w-3.5" /> {deadlineText(job.deadline)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}