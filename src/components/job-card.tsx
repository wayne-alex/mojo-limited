import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { Eyebrow, StatusDot, Tag } from "@/components/worker/ui";
import { useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { deadlineText, pluralize, timeLeft } from "@/lib/format";
import type { JobFeedRow } from "@/lib/types";

/** One row in the job feed. Rendered inside a bordered list, not as a floating card. */
export function JobCard({ job }: { job: JobFeedRow }) {
  const { fmt } = useCurrency();
  const closing = job.status === "open" ? timeLeft(job.bid_window_ends_at) : "";

  return (
    <Link
      href={`/worker/jobs/${job.id}`}
      className={cn(
        "group grid grid-cols-[1fr_auto] items-start gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-muted/40 sm:grid-cols-[132px_1fr_auto]",
        job.locked && "opacity-70",
      )}
    >
      <div className="order-2 text-right sm:order-none sm:text-left">
        <Eyebrow className="hidden sm:block">Up to</Eyebrow>
        <p className="font-heading text-lg font-semibold leading-tight tabular-nums sm:mt-0.5">{fmt(job.budget_max)}</p>
        <p className="mt-0.5 hidden text-xs tabular-nums text-muted-foreground sm:block">
          from {fmt(job.budget_min)}
        </p>
      </div>

      <div className="order-1 min-w-0 sm:order-none">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="truncate font-medium group-hover:text-primary">{job.title}</h3>
          {job.already_bid && <Tag tone="success">Bid placed</Tag>}
          {job.job_type === "survey" && <Tag>Survey</Tag>}
        </div>
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{job.description}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span>{job.client_username}</span>
          <span aria-hidden>·</span>
          <span>Level {job.min_level}+</span>
          <span aria-hidden>·</span>
          <span>Due {deadlineText(job.deadline)}</span>
          <span aria-hidden>·</span>
          <span>{pluralize(job.bid_count, "bid")}</span>
          {job.required_skills.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{job.required_skills.map((s) => s.name).join(", ")}</span>
            </>
          )}
        </p>
      </div>

      <div className="order-3 col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:justify-end sm:text-right">
        <div className="text-xs">
          {job.locked ? (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              {job.lock_reason === "level" ? `Level ${job.min_level} needed` : "Skills needed"}
            </span>
          ) : (
            <>
              {closing && <StatusDot tone="warning">{closing}</StatusDot>}
              <p className="mt-0.5 text-muted-foreground">{pluralize(job.pass_cost, "pass", "passes")} to bid</p>
            </>
          )}
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>
    </Link>
  );
}