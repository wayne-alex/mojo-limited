"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Download,
  Hourglass,
  Paperclip,
  RotateCcw,
  ScanSearch,
  Star,
} from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useJob, useTopBids } from "@/hooks/use-jobs";
import { useCurrency } from "@/lib/currency";
import { JOB_STATUS } from "@/lib/constants";
import { deadlineText, pluralize, timeLeft } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BidCard } from "@/components/bid-card";
import { Skeleton, StarRating } from "@/components/page-kit";
import { Eyebrow, KV, Notice, Panel, StatusDot, Tag } from "@/components/worker/ui";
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

function Steps({ status }: { status: JobStatus }) {
  const current = STEPS.findIndex((s) => s.statuses.includes(status));
  if (current < 0) return null;
  return (
    <ol className="flex items-center">
      {STEPS.map((s, i) => (
        <li key={s.label} className={cn("flex items-center", i < STEPS.length - 1 && "flex-1")}>
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold",
                i <= current ? "bg-primary text-primary-foreground" : "border bg-background text-muted-foreground",
              )}
            >
              {i < current ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={cn("hidden text-xs sm:inline", i === current ? "font-semibold" : "text-muted-foreground")}>{s.label}</span>
          </span>
          {i < STEPS.length - 1 && <span className={cn("mx-3 h-px flex-1", i < current ? "bg-primary" : "bg-border")} />}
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
  const { fmt } = useCurrency();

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
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (!job) return <p className="py-20 text-center text-sm text-muted-foreground">Job not found.</p>;

  const status = JOB_STATUS[job.status] ?? { label: job.status, tone: "neutral" as const };
  const hasAiScore = job.ai_score !== null && job.ai_score !== undefined;
  const aiScore = job.ai_score ?? 0;
  const revisionsLeft = Math.max(0, MAX_REVISIONS - job.revisions_used);

  return (
    <div className="space-y-8">
      <header className="space-y-3 border-b pb-6">
        <Link href="/client/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> My jobs
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Eyebrow>{job.job_type === "survey" ? "Survey task" : "Freelance project"}</Eyebrow>
          <StatusDot tone={status.tone}>{status.label}</StatusDot>
        </div>
        <h1 className="font-heading text-3xl font-semibold leading-tight tracking-tight">{job.title}</h1>
        <p className="text-sm text-muted-foreground">Due {deadlineText(job.deadline)}</p>
        <div className="pt-2">
          <Steps status={job.status} />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Sidebar */}
        <aside className="space-y-4 lg:order-2 lg:sticky lg:top-20 lg:self-start">
          <Panel>
            <Eyebrow>{job.agreed_price ? "Agreed price" : "Budget"}</Eyebrow>
            <p className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight">
              {fmt(job.agreed_price ?? job.budget_max)}
            </p>
            {!job.agreed_price && <p className="text-xs tabular-nums text-muted-foreground">from {fmt(job.budget_min)}</p>}

            <dl className="mt-4 divide-y border-t">
              <KV label="Bids" value={job.bid_count} />
              <KV label="Minimum level" value={`Level ${job.min_level}`} />
              {job.status === "open" && <KV label="Bidding closes" value={timeLeft(job.bid_window_ends_at)} />}
              {job.status === "delivered" && <KV label="Revisions left" value={revisionsLeft} />}
            </dl>

            {job.status === "delivered" && (
              <div className="mt-4 space-y-2 border-t pt-4">
                <Button className="h-10 w-full rounded-lg bg-emerald-600 font-semibold hover:bg-emerald-700" onClick={handleApprove} disabled={approving}>
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  {approving ? "Releasing…" : "Approve & pay"}
                </Button>
                <Button variant="outline" className="h-10 w-full rounded-lg" onClick={() => openDialog("revise")} disabled={revisionsLeft === 0}>
                  <RotateCcw className="mr-1.5 h-4 w-4" /> Request revision
                </Button>
                <Button variant="outline" className="h-10 w-full rounded-lg border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => openDialog("dispute")}>
                  <AlertTriangle className="mr-1.5 h-4 w-4" /> Reject & dispute
                </Button>
              </div>
            )}

            {job.status === "completed" && !rated && (
              <div className="mt-4 border-t pt-4">
                <Button className="h-10 w-full rounded-lg font-semibold" onClick={() => openDialog("rate")}>
                  <Star className="mr-1.5 h-4 w-4" /> Rate the worker
                </Button>
              </div>
            )}
          </Panel>
        </aside>

        {/* Main */}
        <div className="space-y-6 lg:order-1">
          {job.status === "disputed" && (
            <Notice tone="danger" icon={AlertTriangle} title="This job is in dispute">
              An admin is reviewing it and will contact you with the outcome.
            </Notice>
          )}
          {(job.status === "in_progress" || job.status === "bid_accepted") && (
            <Notice tone="info" icon={Hourglass} title="The worker is on it">
              {fmt(job.agreed_price)} is held safely in escrow until you approve the work.
            </Notice>
          )}
          {job.status === "completed" && (
            <Notice tone="success" icon={CheckCircle2} title="Job completed">
              Payment has been released to the worker.
            </Notice>
          )}
          {job.status === "cancelled" && <Notice title="This job was cancelled" />}

          <Panel title="Brief">
            <p className="whitespace-pre-wrap text-sm leading-7">{job.description}</p>
            {job.attachment && (
              <a href={job.attachment} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition hover:bg-muted">
                <Paperclip className="h-4 w-4 text-muted-foreground" /> Your attachment
              </a>
            )}
          </Panel>

          {/* Bids */}
          {job.status === "open" && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Top bids</h2>
                {top.length > 0 && <Tag tone="info">{pluralize(job.bid_count, "bid")} total</Tag>}
              </div>
              {bidsLoading ? (
                <Skeleton className="h-44" />
              ) : top.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-card py-12 text-center">
                  <Hourglass className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-semibold">No bids yet</p>
                  <p className="text-sm text-muted-foreground">Workers are viewing your job. Check back soon.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {top.map((bid) => (
                    <BidCard key={bid.id} bid={bid} recommended={recommended?.id === bid.id} onAccept={() => setPendingBid(bid)} />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Delivery */}
          {job.status === "delivered" && (
            <>
              <Panel title="Delivery" description="What the worker sent you.">
                <p className="whitespace-pre-wrap text-sm leading-7">{job.delivery_text || "No message provided."}</p>
                {job.delivery_file_url && (
                  <a href={job.delivery_file_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-primary transition hover:bg-muted">
                    <Download className="h-4 w-4" /> Open delivered file
                  </a>
                )}
              </Panel>

              <Panel title="AI content check" description={`Costs KES ${AI_CHECK_COST}.`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Bot className="h-4 w-4" />
                    {job.allow_ai === false ? "You asked for human-written work." : "See how likely this delivery is AI-generated."}
                  </p>
                  {hasAiScore ? (
                    <Tag tone={aiScore >= 60 ? "danger" : aiScore >= 30 ? "warning" : "success"}>{aiScore}% likely AI</Tag>
                  ) : (
                    <Button variant="outline" className="h-9 rounded-lg" onClick={handleCheckAi} disabled={checkingAi}>
                      <ScanSearch className="mr-1.5 h-4 w-4" />
                      {checkingAi ? "Scanning…" : "Run check"}
                    </Button>
                  )}
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>

      {/* Confirm accept */}
      <Dialog open={!!pendingBid} onOpenChange={(o) => !o && !accepting && setPendingBid(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept this bid?</DialogTitle>
            <DialogDescription>
              {pendingBid && (
                <>
                  <b>{pendingBid.worker_username}</b> will do this job for <b>{fmt(pendingBid.price)}</b> in{" "}
                  {pluralize(pendingBid.delivery_days, "day")}. That amount moves from your wallet into escrow now and is only
                  released when you approve the work.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="h-10 flex-1 rounded-lg" onClick={() => setPendingBid(null)} disabled={accepting}>
              Cancel
            </Button>
            <Button className="h-10 flex-1 rounded-lg font-semibold" onClick={confirmAccept} disabled={accepting}>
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
            {dialog === "revise" && <DialogDescription>You have {pluralize(revisionsLeft, "revision")} left on this job.</DialogDescription>}
            {dialog === "dispute" && <DialogDescription>An admin will review the work and decide how to resolve it.</DialogDescription>}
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
              <Textarea value={text} onChange={(e) => setText(e.target.value)} required={dialog !== "rate"} className="rounded-lg" />
            </div>
            <Button type="submit" variant={dialog === "dispute" ? "destructive" : "default"} disabled={submitting} className="h-10 w-full rounded-lg font-semibold">
              {submitting ? "Sending…" : dialog === "revise" ? "Send request" : dialog === "dispute" ? "Open dispute" : "Submit rating"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}