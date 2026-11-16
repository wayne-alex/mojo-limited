"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Hourglass,
  Inbox,
  Plus,
  Users,
  Eye,
  type LucideIcon,
} from "lucide-react";
import { useMyJobs } from "@/hooks/use-jobs";
import { Button } from "@/components/ui/button";
import { EmptyState, JobStatusBadge, PageHeader, Skeleton, StatCard } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import { deadlineText, money, pluralize } from "@/lib/format";
import type { Job, JobStatus } from "@/lib/types";

type Tab = "all" | "open" | "active" | "review" | "done";

const GROUPS: Record<Exclude<Tab, "all">, JobStatus[]> = {
  open: ["open", "draft"],
  active: ["bid_accepted", "in_progress"],
  review: ["delivered"],
  done: ["completed"],
};

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "active", label: "In progress" },
  { id: "review", label: "Needs review" },
  { id: "done", label: "Completed" },
];

function inTab(job: Job, tab: Tab) {
  return tab === "all" || GROUPS[tab].includes(job.status);
}

export default function ClientDashboardPage() {
  const { jobs, isLoading } = useMyJobs();
  const [tab, setTab] = useState<Tab>("all");

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: jobs.length, open: 0, active: 0, review: 0, done: 0 };
    for (const j of jobs) (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).forEach((k) => {
      if (GROUPS[k].includes(j.status)) c[k]++;
    });
    return c;
  }, [jobs]);

  const visible = useMemo(
    () =>
      jobs
        .filter((j) => inTab(j, tab))
        // Jobs waiting on the client float to the top.
        .sort((a, b) => Number(b.status === "delivered") - Number(a.status === "delivered")),
    [jobs, tab],
  );

  const stats: { label: string; value: number; icon: LucideIcon; tone: "info" | "warning" | "success" | "neutral" }[] = [
    { label: "Open for bids", value: counts.open, icon: Inbox, tone: "info" },
    { label: "In progress", value: counts.active, icon: Hourglass, tone: "warning" },
    { label: "Needs review", value: counts.review, icon: Eye, tone: "warning" },
    { label: "Completed", value: counts.done, icon: CheckCircle2, tone: "success" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Jobs"
        description="Manage your posted jobs and review incoming bids."
        action={
          <Link href="/client/jobs/new">
            <Button className="h-10 rounded-xl">
              <Plus className="mr-1.5 h-4 w-4" /> Post a Job
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs yet"
          text="Post your first job and get bids from skilled workers within minutes."
          action={
            <Link href="/client/jobs/new">
              <Button className="rounded-xl">Post your first job</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <StatCard key={s.label} {...s} />
            ))}
          </div>

          {counts.review > 0 && (
            <button
              onClick={() => setTab("review")}
              className="flex w-full items-center gap-3 rounded-2xl bg-primary/10 px-4 py-3 text-left text-sm text-primary transition hover:bg-primary/15"
            >
              <Eye className="h-5 w-5 shrink-0" />
              <span className="font-medium">
                {pluralize(counts.review, "job")} delivered and waiting for your review.
              </span>
            </button>
          )}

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
                <span
                  className={cn(
                    "rounded-full px-1.5 text-xs",
                    tab === t.id ? "bg-white/20" : "bg-muted",
                  )}
                >
                  {counts[t.id]}
                </span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nothing in this category.</p>
          ) : (
            <div className="grid gap-3">
              {visible.map((job) => {
                const needsReview = job.status === "delivered";
                return (
                  <Link
                    key={job.id}
                    href={`/client/jobs/${job.id}`}
                    className={cn(
                      "group block rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md",
                      needsReview && "border-primary/50",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 truncate text-lg font-semibold group-hover:text-primary">
                        {job.title}
                      </h3>
                      <JobStatusBadge status={job.status} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5" /> {deadlineText(job.deadline)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" /> {pluralize(job.bid_count, "bid")}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                          {job.agreed_price ? "Agreed price" : "Budget"}
                        </p>
                        <p className="font-semibold">
                          {job.agreed_price
                            ? money(job.agreed_price)
                            : `${money(job.budget_min)} – ${money(job.budget_max)}`}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-xl px-4 py-2 text-sm font-medium",
                          needsReview ? "bg-primary text-primary-foreground" : "bg-muted",
                        )}
                      >
                        {needsReview ? "Review work" : "Manage"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}