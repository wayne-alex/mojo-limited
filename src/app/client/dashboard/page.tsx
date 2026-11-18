"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, ChevronRight, Eye, Plus } from "lucide-react";
import { useMyJobs } from "@/hooks/use-jobs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/page-kit";
import { EmptyNote, Notice, PageHead, Panel, StatStrip, StatusDot, UnderlineTabs } from "@/components/worker/ui";
import { JOB_STATUS } from "@/lib/constants";
import { useCurrency } from "@/lib/currency";
import { deadlineText, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { JobStatus } from "@/lib/types";

type Tab = "all" | "open" | "active" | "review" | "done";

const GROUPS: Record<Exclude<Tab, "all">, JobStatus[]> = {
  open: ["open", "draft"],
  active: ["bid_accepted", "in_progress"],
  review: ["delivered"],
  done: ["completed"],
};

export default function ClientDashboardPage() {
  const { jobs, isLoading } = useMyJobs();
  const { fmt } = useCurrency();
  const [tab, setTab] = useState<Tab>("all");

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { all: jobs.length, open: 0, active: 0, review: 0, done: 0 };
    for (const j of jobs)
      (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).forEach((k) => {
        if (GROUPS[k].includes(j.status)) c[k]++;
      });
    return c;
  }, [jobs]);

  const visible = useMemo(
    () =>
      jobs
        .filter((j) => tab === "all" || GROUPS[tab].includes(j.status))
        .sort((a, b) => Number(b.status === "delivered") - Number(a.status === "delivered")),
    [jobs, tab],
  );

  return (
    <div className="space-y-6">
      <PageHead
        eyebrow="Hiring"
        title="My jobs"
        description="Post work, compare bids and release payment when you're happy."
        actions={
          <Link href="/client/jobs/new">
            <Button className="h-10 rounded-lg font-semibold">
              <Plus className="mr-1.5 h-4 w-4" /> Post a job
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </div>
      ) : jobs.length === 0 ? (
        <Panel flush>
          <EmptyNote
            icon={Briefcase}
            title="No jobs yet"
            text="Post your first job and workers will start bidding within minutes."
            action={
              <Link href="/client/jobs/new">
                <Button className="rounded-lg">Post your first job</Button>
              </Link>
            }
          />
        </Panel>
      ) : (
        <>
          <StatStrip
            items={[
              { label: "Open for bids", value: counts.open },
              { label: "In progress", value: counts.active },
              { label: "Needs review", value: counts.review },
              { label: "Completed", value: counts.done },
            ]}
          />

          {counts.review > 0 && (
            <Notice tone="info" icon={Eye} title={`${pluralize(counts.review, "delivery", "deliveries")} waiting for your review`}>
              <button onClick={() => setTab("review")} className="font-medium text-primary hover:underline">
                Show them
              </button>
            </Notice>
          )}

          <UnderlineTabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "open", label: "Open", count: counts.open },
              { id: "active", label: "In progress", count: counts.active },
              { id: "review", label: "Needs review", count: counts.review },
              { id: "done", label: "Completed", count: counts.done },
            ]}
          />

          <Panel flush>
            {visible.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-muted-foreground">Nothing in this view.</p>
            ) : (
              <ul className="divide-y">
                {visible.map((job) => {
                  const s = JOB_STATUS[job.status] ?? { label: job.status, tone: "neutral" as const };
                  const needsReview = job.status === "delivered";
                  return (
                    <li key={job.id}>
                      <Link
                        href={`/client/jobs/${job.id}`}
                        className={cn(
                          "group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 border-l-2 border-transparent px-5 py-4 transition-colors hover:bg-muted/40 sm:grid-cols-[1fr_150px_150px_auto]",
                          needsReview && "border-l-primary bg-primary/[0.03]",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium group-hover:text-primary">{job.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Due {deadlineText(job.deadline)} · {pluralize(job.bid_count, "bid")}
                          </p>
                        </div>
                        <div className="hidden sm:block">
                          <StatusDot tone={s.tone}>{s.label}</StatusDot>
                        </div>
                        <p className="text-right text-sm font-semibold tabular-nums sm:text-left">
                          {job.agreed_price ? fmt(job.agreed_price) : `Up to ${fmt(job.budget_max)}`}
                          <span className="block text-[11px] font-normal text-muted-foreground">
                            {job.agreed_price ? "Agreed price" : "Budget"}
                          </span>
                        </p>
                        <ChevronRight className="hidden h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary sm:block" />
                        <div className="sm:hidden">
                          <StatusDot tone={s.tone}>{s.label}</StatusDot>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}