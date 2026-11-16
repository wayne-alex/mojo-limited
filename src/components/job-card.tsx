import Link from "next/link";
import { CalendarClock, CheckCircle2, Lock, Ticket, Timer, Users } from "lucide-react";
import { Pill } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import { deadlineText, money, moneyShort, pluralize, timeLeft } from "@/lib/format";
import type { JobFeedRow } from "@/lib/types";

export function JobCard({ job }: { job: JobFeedRow }) {
  const closing = job.status === "open" ? timeLeft(job.bid_window_ends_at) : "";

  return (
    <Link
      href={`/worker/jobs/${job.id}`}
      className={cn(
        "group block rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md",
        job.locked && "bg-muted/30",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 truncate text-lg font-semibold group-hover:text-primary">{job.title}</h3>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Pill tone="info">Level {job.min_level}+</Pill>
            {job.job_type === "survey" && <Pill tone="neutral">Survey</Pill>}
            {job.already_bid && (
              <Pill tone="success">
                <CheckCircle2 className="h-3 w-3" /> Bid placed
              </Pill>
            )}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tracking-tight">{moneyShort(job.budget_max)}</p>
          <p className="text-[11px] text-muted-foreground">
            {moneyShort(job.budget_min)} – {moneyShort(job.budget_max)}
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{job.description}</p>

      {job.required_skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.required_skills.map((s) => (
            <span key={s.id} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {s.name}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <span>by {job.client_username}</span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5" /> {deadlineText(job.deadline)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> {pluralize(job.bid_count, "bid")}
        </span>
        {closing && (
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
            <Timer className="h-3.5 w-3.5" /> {closing}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-4">
        {job.locked ? (
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Lock className="h-4 w-4" />
            {job.lock_reason === "level" ? `Requires Level ${job.min_level}` : "Missing required skills"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Ticket className="h-3.5 w-3.5" /> {pluralize(job.pass_cost, "pass", "passes")} to bid
          </span>
        )}
        {!job.locked && (
          <span
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium",
              job.already_bid ? "bg-muted" : "bg-primary text-primary-foreground",
            )}
          >
            {job.already_bid ? "View bid" : "Bid now"}
          </span>
        )}
      </div>
    </Link>
  );
}