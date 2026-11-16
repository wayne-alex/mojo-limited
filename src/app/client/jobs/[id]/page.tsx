"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Download,
  Hourglass,
  Paperclip,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useJob, useTopBids } from "@/hooks/use-jobs";
import { money, deadlineText, timeLeft, pluralize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BidCard } from "@/components/bid-card";
import { JobStatusBadge, PageHeader, Pill, Skeleton, StarRating } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import type { BidWithBreakdown, JobStatus } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MAX_REVISIONS = 2;
const AI_CHECK_COST = 10;

const STEPS: { label: string; statuses: JobStatus[] }[] = [
  { label: "Posted", statuses: ["draft", "open"] },
  { label: "Hired", statuses: ["bid_accepted"] },
  { label: "Working", statuses: ["in_progress"] },
  { label: "Delivered", statuses: ["delivered"] },
  { label: "Done", statuses: ["completed"] },
];

function Progress({ status }: { status: JobStatus }) {
  const current = STEPS.findIndex((s) => s.statuses.includes(status));
  if (current < 0) return null; // disputed / cancelled get their own banner
  return (
    <ol className="flex items-center">
      {STEPS.map((s, i) => (
        <li key={s.label} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
          <span className="flex flex-col items-center gap-1.5">
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition",
                i < current && "bg-primary text-primary-foreground",
                i === current && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                i > current && "bg-muted text-muted-foreground",
              )}
            >
              {i < current ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </span>
            <span className={cn("text-[11px]", i <= current ? "font-medium" : "text-muted-foreground")}>{s.label}</span>
          </span>
          {i < STEPS.length - 1 && (
            <span className={cn("mx-1 mb-5 h-0.5 flex-1 rounded", i < current ? "bg-primary" : "bg-muted")} />
          )}
        </li>
      ))}
    </ol>
  );
}

export default function ClientJobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { job, isLoading, mutate } = useJob(id);
  const { top, recommended, mutate: refreshBids, isLoading: bidsLoading } = useTopBids(id, job?.status === "open");

  const [pendingBid, setPendingBid] = useState<BidWithBreakdown | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [checkingAi, setCheckingAi] = useState(false);

  const [dialog, setDialog] = useState<"revise" | "dispute" | "rate" | null>(null);
  const [text, setText] = useState("");
  const [stars, setStars] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [rated, setRated] = useState(false);

  function openDialog(kind: "revise" | "dispute" | "rate") {
    setText("");
    setStars(5);
    setDialog(kind);
  }

  async function confirmAccept() {
    if (!pendingBid) return;
    setAccepting(true);
    try {
      await api.post(`/api/jobs/${id}/accept/${pendingBid.id}/`);
      toast.success("Bid accepted. Funds moved to escrow.");
      setPendingBid(null);
      await Promise.all([mutate(), refreshBids()]);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setAccepting(false);
    }
  }

  async function handleApprove() {
    setApproving(true);
    try {
      await api.post(`/api/jobs/${id}/approve/`);
      toast.success("Work approved. Payment released.");
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setApproving(false);
    }
  }

  async function handleCheckAi() {
    setCheckingAi(true);
    try {
      const res = await api.post(`/api/jobs/${id}/check-ai/`);
      toast.success(`AI score: ${res.data.ai_score}%`);
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setCheckingAi(false);
    }
  }

  async function submitDialog(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (dialog === "revise") {
        await api.post(`/api/jobs/${id}/revise/`, { feedback: text });
        toast.success("Revision requested.");
      } else if (dialog === "dispute") {
        await api.post(`/api/jobs/${id}/dispute/`, { reason: text });
        toast.success("Dispute opened. An admin will review it.");
      } else if (dialog === "rate") {
        await api.post(`/api/jobs/${id}/rate/`, { score: stars, comment: text });
        toast.success("Thanks for your rating.");
        setRated(true);
      }
      setDialog(null);
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-20" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (!job) {
    return <p className="py-16 text-center text-muted-foreground">Job not found.</p>;
  }

  const hasAiScore = job.ai_score !== null && job.ai_score !== undefined;
  const revisionsLeft = Math.max(0, MAX_REVISIONS - job.revisions_used);

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/client/dashboard"
        backLabel="My Jobs"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {job.title}
            <JobStatusBadge status={job.status} />
          </span>
        }
        description={`Deadline ${deadlineText(job.deadline)}`}
      />

      {/* Progress */}
      <div className="rounded-2xl border bg-card px-5 pb-3 pt-5 shadow-sm">
        <Progress status={job.status} />
        {job.status === "disputed" && (
          <p className="flex items-center gap-2 pb-2 text-sm text-red-600 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" /> This job is in dispute. An admin is reviewing it.
          </p>
        )}
        {job.status === "cancelled" && <p className="pb-2 text-sm text-muted-foreground">This job was cancelled.</p>}
      </div>

      {/* Details */}
      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{job.description}</p>

        {job.attachment_url && (
          <a
            href={job.attachment_url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition hover:bg-muted"
          >
            <Paperclip className="h-4 w-4 text-primary" /> View attachment
          </a>
        )}

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Budget</dt>
            <dd className="mt-0.5 text-sm font-semibold">
              {money(job.budget_min)} – {money(job.budget_max)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Bids</dt>
            <dd className="mt-0.5 text-sm font-semibold">{job.bid_count}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Min level</dt>
            <dd className="mt-0.5 text-sm font-semibold">Level {job.min_level}</dd>
          </div>
          {job.agreed_price ? (
            <div>
              <dt className="text-xs text-muted-foreground">Agreed price</dt>
              <dd className="mt-0.5 text-sm font-semibold text-primary">{money(job.agreed_price)}</dd>
            </div>
          ) : (
            job.status === "open" && (
              <div>
                <dt className="text-xs text-muted-foreground">Bidding</dt>
                <dd className="mt-0.5 text-sm font-semibold">{timeLeft(job.bid_window_ends_at)}</dd>
              </div>
            )
          )}
        </dl>
      </div>

      {/* OPEN: bids */}
      {job.status === "open" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Users className="h-5 w-5 text-primary" /> Top bids
            </h2>
            {top.length > 0 && <Pill tone="info">{pluralize(job.bid_count, "bid")} total</Pill>}
          </div>
          {bidsLoading ? (
            <Skeleton className="h-44" />
          ) : top.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card py-12 text-center">
              <Hourglass className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-medium">No bids yet</p>
              <p className="text-sm text-muted-foreground">Workers are viewing your job. Check back soon.</p>
            </div>
          ) : (
            <div className="space-y-5 pt-2">
              {top.map((bid) => (
                <BidCard
                  key={bid.id}
                  bid={bid}
                  recommended={recommended?.id === bid.id}
                  onAccept={() => setPendingBid(bid)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* IN PROGRESS */}
      {(job.status === "in_progress" || job.status === "bid_accepted") && (
        <div className="flex items-center gap-4 rounded-2xl bg-blue-500/10 p-5 text-blue-700 dark:text-blue-300">
          <Hourglass className="h-8 w-8 shrink-0" />
          <div>
            <p className="font-semibold">The worker is on it</p>
            <p className="text-sm opacity-80">Agreed price {money(job.agreed_price)}, held safely in escrow.</p>
          </div>
        </div>
      )}

      {/* DELIVERED */}
      {job.status === "delivered" && (
        <section className="space-y-4 rounded-2xl border border-primary/40 bg-card p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Work delivered</h2>
            <p className="text-sm text-muted-foreground">Review the delivery, then approve or ask for changes.</p>
          </div>

          <div className="space-y-4 rounded-xl bg-muted/50 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Message</p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{job.delivery_text || "No message provided."}</p>
            </div>
            {job.delivery_file_url && (
              <a
                href={job.delivery_file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-background px-3.5 py-2 text-sm font-medium text-primary ring-1 ring-border transition hover:ring-primary/40"
              >
                <Download className="h-4 w-4" /> Open delivered file
              </a>
            )}
          </div>

          {/* AI check */}
          <div className="rounded-xl border p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Bot className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">AI content check</p>
                <p className="text-xs text-muted-foreground">
                  See how likely the delivery is AI-generated. Costs KES {AI_CHECK_COST}.
                  {job.allow_ai === false && " You asked for human-written work."}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button variant="outline" className="rounded-xl" onClick={handleCheckAi} disabled={checkingAi || hasAiScore}>
                <ScanSearch className="mr-1.5 h-4 w-4" />
                {checkingAi ? "Scanning…" : hasAiScore ? "Checked" : `Run check · KES ${AI_CHECK_COST}`}
              </Button>
              {hasAiScore && (
                <Pill tone={(job.ai_score as number) >= 60 ? "danger" : (job.ai_score as number) >= 30 ? "warning" : "success"}>
                  {job.ai_score}% likely AI
                </Pill>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Button className="h-11 rounded-xl bg-emerald-600 font-semibold hover:bg-emerald-700" onClick={handleApprove} disabled={approving}>
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              {approving ? "Releasing…" : "Approve & pay"}
            </Button>
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => openDialog("revise")} disabled={revisionsLeft === 0}>
              <RotateCcw className="mr-1.5 h-4 w-4" /> Revision ({revisionsLeft} left)
            </Button>
            <Button variant="outline" className="h-11 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => openDialog("dispute")}>
              <AlertTriangle className="mr-1.5 h-4 w-4" /> Dispute
            </Button>
          </div>
        </section>
      )}

      {/* COMPLETED */}
      {job.status === "completed" && (
        <div className="flex flex-col items-center rounded-2xl bg-emerald-500/10 p-8 text-center text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-10 w-10" />
          <p className="mt-3 text-lg font-semibold">Job completed</p>
          <p className="text-sm opacity-80">Payment has been released to the worker.</p>
          {!rated && (
            <Button className="mt-5 rounded-xl bg-emerald-600 hover:bg-emerald-700" onClick={() => openDialog("rate")}>
              <Star className="mr-1.5 h-4 w-4" /> Rate the worker
            </Button>
          )}
        </div>
      )}

      {/* Confirm accept */}
      <Dialog open={!!pendingBid} onOpenChange={(o) => !o && !accepting && setPendingBid(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept this bid?</DialogTitle>
            <DialogDescription>
              {pendingBid && (
                <>
                  <b>{pendingBid.worker_username}</b> will do this job for <b>{money(pendingBid.price)}</b> in{" "}
                  {pluralize(pendingBid.delivery_days, "day")}. That amount moves from your wallet into escrow now and is
                  only released when you approve the work.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={() => setPendingBid(null)} disabled={accepting}>
              Cancel
            </Button>
            <Button className="h-11 flex-1 rounded-xl font-semibold" onClick={confirmAccept} disabled={accepting}>
              {accepting ? "Accepting…" : "Accept & fund escrow"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Revise / dispute / rate */}
      <Dialog open={dialog !== null} onOpenChange={(o) => !o && !submitting && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "revise" && "Request a revision"}
              {dialog === "dispute" && "Reject & open dispute"}
              {dialog === "rate" && "Rate the worker"}
            </DialogTitle>
            {dialog === "revise" && (
              <DialogDescription>You have {pluralize(revisionsLeft, "revision")} left on this job.</DialogDescription>
            )}
            {dialog === "dispute" && (
              <DialogDescription>An admin will review the work and decide how to resolve it.</DialogDescription>
            )}
          </DialogHeader>
          <form onSubmit={submitDialog} className="space-y-4">
            {dialog === "rate" && (
              <div className="flex justify-center py-1">
                <StarRating value={stars} onChange={setStars} size="lg" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-[13px] font-medium">
                {dialog === "revise" && "What needs to change?"}
                {dialog === "dispute" && "Why are you rejecting this work?"}
                {dialog === "rate" && "Comment (optional)"}
              </Label>
              <Textarea value={text} onChange={(e) => setText(e.target.value)} required={dialog !== "rate"} />
            </div>
            <Button
              type="submit"
              variant={dialog === "dispute" ? "destructive" : "default"}
              disabled={submitting}
              className="h-11 w-full rounded-xl font-semibold"
            >
              {submitting
                ? "Sending…"
                : dialog === "revise"
                  ? "Send request"
                  : dialog === "dispute"
                    ? "Open dispute"
                    : "Submit rating"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}