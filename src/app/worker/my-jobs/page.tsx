"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Briefcase, ChevronRight } from "lucide-react";
import { useMyJobs } from "@/hooks/use-jobs";
import { Skeleton } from "@/components/page-kit";
import { EmptyNote, PageHead, Panel, StatusDot, UnderlineTabs } from "@/components/worker/ui";
import { JOB_STATUS } from "@/lib/constants";
import { useCurrency } from "@/lib/currency";
import { deadlineText } from "@/lib/format";
import type { JobStatus } from "@/lib/types";

type Tab = "all" | "bidding" | "active" | "submitted" | "done";

const GROUPS: Record<Exclude<Tab, "all">, JobStatus[]> = {
  bidding: ["open"],
  active: ["bid_accepted", "in_progress"],
  submitted: ["delivered", "disputed"],
  done: ["completed"],
};

export default function MyJobsPage() {
  const { jobs, isLoading } = useMyJobs();
  const { fmt } = useCurrency();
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
      <PageHead eyebrow="Workspace" title="My jobs" description="Everything you've bid on, in one place." />

      <UnderlineTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "all", label: "All", count: counts.all },
          { id: "bidding", label: "Bidding", count: counts.bidding },
          { id: "active", label: "In progress", count: counts.active },
          { id: "submitted", label: "Submitted", count: counts.submitted },
          { id: "done", label: "Completed", count: counts.done },
        ]}
      />

      <Panel flush>
        {isLoading ? (
          <div className="p-5">
            <Skeleton className="mb-3 h-14" />
            <Skeleton className="mb-3 h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : visible.length === 0 ? (
          <EmptyNote
            icon={Briefcase}
            title={jobs.length === 0 ? "No jobs yet" : "Nothing in this view"}
            text={jobs.length === 0 ? "Jobs you bid on will appear here." : undefined}
            action={
              jobs.length === 0 && (
                <Link href="/worker/dashboard" className="text-sm font-medium text-primary hover:underline">
                  Find work
                </Link>
              )
            }
          />
        ) : (
          <ul className="divide-y">
            {visible.map((job) => {
              const s = JOB_STATUS[job.status] ?? { label: job.status, tone: "neutral" as const };
              return (
                <li key={job.id}>
                  <Link
                    href={`/worker/jobs/${job.id}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-5 py-4 transition-colors hover:bg-muted/40 sm:grid-cols-[1fr_140px_150px_auto]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium group-hover:text-primary">{job.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {job.client_username} · Due {deadlineText(job.deadline)}
                      </p>
                    </div>
                    <div className="hidden sm:block">
                      <StatusDot tone={s.tone}>{s.label}</StatusDot>
                    </div>
                    <p className="text-right text-sm font-semibold tabular-nums sm:text-left">
                      {fmt(job.agreed_price ?? job.budget_max)}
                      <span className="block text-[11px] font-normal text-muted-foreground">
                        {job.agreed_price ? "Agreed" : "Budget max"}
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
    </div>
  );
}