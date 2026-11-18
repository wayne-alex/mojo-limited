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
  FileText,
  Hourglass,
  Lock,
  Paperclip,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useJob } from "@/hooks/use-jobs";
import { useWallet } from "@/hooks/use-wallet";
import { useAuth } from "@/providers/auth-provider";
import { useCurrency } from "@/lib/currency";
import { BID_STATUS, JOB_STATUS } from "@/lib/constants";
import { deadlineText, pluralize, timeAgo, timeLeft } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/page-kit";
import { Eyebrow, KV, Notice, Panel, StatusDot, Tag } from "@/components/worker/ui";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MAX_FILE_MB = 2;

export default function WorkerJobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const { job, isLoading, mutate } = useJob(id);
  const { wallet, refresh: refreshWallet } = useWallet();
  const { fmt, currency } = useCurrency();

  const [dialog, setDialog] = useState<"bid" | "deliver" | "survey" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [price, setPrice] = useState("");
  const [days, setDays] = useState("3");
  const [message, setMessage] = useState("");
  const [deliveryText, setDeliveryText] = useState("");
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  function onFile(f: File | null) {
    if (f && f.size > MAX_FILE_MB * 1024 * 1024) return toast.error(`File is too large. Max ${MAX_FILE_MB}MB.`);
    setDeliveryFile(f);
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

  const myBid = job.my_bid;
  const isSurvey = job.job_type === "survey";
  const isAccepted = myBid?.status === "accepted";
  const questions = job.survey_questions ?? [];
  const status = JOB_STATUS[job.status] ?? { label: job.status, tone: "neutral" as const };

  const myLevel = user?.worker_profile?.level ?? 1;
  const mySkillIds = user?.worker_profile?.skills.map((s) => s.id) ?? [];
  const missingLevel = myLevel < job.min_level;
  const missingSkills = job.required_skills.some((s) => !mySkillIds.includes(s.id));
  const locked = missingLevel || missingSkills;

  const passBalance = Number.parseFloat(wallet?.pass?.available ?? "");
  const notEnoughPasses = Number.isFinite(passBalance) && passBalance < job.pass_cost;
  const bidPrice = Number(price);
  const answeredAll = questions.length > 0 && questions.every((q) => answers[q.id]);

  async function run(fn: () => Promise<void>, success: string, after?: () => void) {
    setSubmitting(true);
    try {
      await fn();
      toast.success(success);
      setDialog(null);
      after?.();
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const placeBid = (e: React.FormEvent) => {
    e.preventDefault();
    return run(
      async () => {
        await api.post(`/api/jobs/${id}/bids/`, { price, delivery_days: parseInt(days, 10), message });
      },
      "Bid placed",
      () => refreshWallet(),
    );
  };
  const submitDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("delivery_text", deliveryText);
    if (deliveryFile) fd.append("delivery_file", deliveryFile);
    return run(async () => {
      await api.post(`/api/jobs/${id}/deliver/`, fd, { headers: { "Content-Type": "multipart/form-data" } });
    }, "Work submitted");
  };
  const submitSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    return run(async () => {
      await api.post(`/api/jobs/${id}/submit-survey/`, { answers });
    }, "Survey submitted");
  };

  const fieldCls = "h-10 rounded-lg";

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="space-y-3 border-b pb-6">
        <Link href="/worker/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Find work
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Eyebrow>{isSurvey ? "Survey task" : "Freelance project"}</Eyebrow>
          <StatusDot tone={status.tone}>{status.label}</StatusDot>
          <Tag tone="info">Level {job.min_level}+</Tag>
        </div>
        <h1 className="font-heading text-3xl font-semibold leading-tight tracking-tight">{job.title}</h1>
        <p className="text-sm text-muted-foreground">
          Posted by <span className="font-medium text-foreground">{job.client_username}</span> · Due {deadlineText(job.deadline)}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Sidebar (first in DOM so it shows first on mobile) */}
        <aside className="space-y-4 lg:order-2 lg:sticky lg:top-20 lg:self-start">
          <Panel>
            <Eyebrow>{job.agreed_price ? "Agreed price" : "Budget"}</Eyebrow>
            <p className="mt-1 font-heading text-3xl font-semibold tabular-nums tracking-tight">
              {fmt(job.agreed_price ?? job.budget_max)}
            </p>
            {!job.agreed_price && (
              <p className="text-xs tabular-nums text-muted-foreground">from {fmt(job.budget_min)}</p>
            )}

            <dl className="mt-4 divide-y border-t">
              <KV label="Bids so far" value={job.bid_count} />
              <KV label="Cost to bid" value={pluralize(job.pass_cost, "pass", "passes")} />
              {job.status === "open" && <KV label="Bidding closes" value={timeLeft(job.bid_window_ends_at)} />}
              {isSurvey && <KV label="Questions" value={questions.length} />}
            </dl>

            {/* Primary action */}
            <div className="mt-4 space-y-2 border-t pt-4">
              {!myBid && job.status === "open" && locked && (
                <div className="flex items-start gap-2.5 text-sm">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium">
                      {missingLevel ? `Needs Level ${job.min_level} (you're ${myLevel})` : "Missing required skills"}
                    </p>
                    {missingSkills && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Required: {job.required_skills.map((s) => s.name).join(", ")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {!myBid && job.status === "open" && !locked &&
                (notEnoughPasses ? (
                  <>
                    <Link href="/worker/wallet">
                      <Button className="h-10 w-full rounded-lg font-semibold">Buy passes to bid</Button>
                    </Link>
                    <p className="text-center text-xs text-muted-foreground">
                      You have {passBalance}, this job needs {job.pass_cost}.
                    </p>
                  </>
                ) : (
                  <Button className="h-10 w-full rounded-lg font-semibold" onClick={() => setDialog("bid")}>
                    Place a bid
                  </Button>
                ))}

              {isAccepted && job.status === "in_progress" && !isSurvey && (
                <Button className="h-10 w-full rounded-lg font-semibold" onClick={() => setDialog("deliver")}>
                  Submit work
                </Button>
              )}
              {isAccepted && job.status === "in_progress" && isSurvey && (
                <Button className="h-10 w-full rounded-lg font-semibold" onClick={() => setDialog("survey")}>
                  Start survey
                </Button>
              )}

              {myBid && !(isAccepted && job.status === "in_progress") && (
                <p className="text-center text-xs text-muted-foreground">No action needed right now.</p>
              )}
            </div>
          </Panel>

          {myBid && (
            <Panel
              title="Your bid"
              action={<Tag tone={BID_STATUS[myBid.status]?.tone}>{BID_STATUS[myBid.status]?.label ?? myBid.status}</Tag>}
            >
              <p className="font-heading text-2xl font-semibold tabular-nums">{fmt(myBid.price)}</p>
              <p className="text-xs text-muted-foreground">
                Delivery in {pluralize(myBid.delivery_days, "day")} · placed {timeAgo(myBid.created_at)}
              </p>
              {myBid.message && (
                <p className="mt-3 border-l-2 pl-3 text-sm leading-relaxed text-muted-foreground">{myBid.message}</p>
              )}
            </Panel>
          )}
        </aside>

        {/* Main column */}
        <div className="space-y-6 lg:order-1">
          {job.allow_ai === false && (
            <Notice tone="warning" icon={Bot} title="AI-generated content isn't accepted">
              The client wants human-written work. Deliveries flagged as AI may be rejected and can affect your account.
            </Notice>
          )}
          {myBid?.status === "submitted" && job.status === "open" && (
            <Notice tone="info" icon={Hourglass} title="Bid submitted">
              The client is reviewing bids. You&apos;ll be notified if you&apos;re chosen.
            </Notice>
          )}
          {myBid?.status === "rejected" && (
            <Notice tone="neutral" icon={X} title="Not selected this time">
              The client chose another worker.
            </Notice>
          )}
          {isAccepted && job.status === "in_progress" && job.revisions_used > 0 && (
            <Notice tone="warning" icon={RotateCcw} title="The client asked for a revision">
              Update your work and submit it again. Revisions used: {job.revisions_used}.
            </Notice>
          )}
          {isAccepted && job.status === "delivered" && (
            <Notice tone="warning" icon={Hourglass} title={isSurvey ? "Survey submitted" : "Work submitted"}>
              Waiting for the client to review and approve.
            </Notice>
          )}
          {isAccepted && job.status === "disputed" && (
            <Notice tone="danger" icon={AlertTriangle} title="This job is in dispute">
              An admin is reviewing the delivery. You&apos;ll be notified of the outcome.
            </Notice>
          )}
          {isAccepted && job.status === "completed" && (
            <Notice tone="success" icon={CheckCircle2} title="Job completed">
              Your earnings are in your pending balance and become available after the 48-hour hold.
            </Notice>
          )}

          <Panel title="Brief">
            <p className="whitespace-pre-wrap text-sm leading-7">{job.description}</p>
            {job.attachment && (
              <a
                href={job.attachment}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition hover:bg-muted"
              >
                <Paperclip className="h-4 w-4 text-muted-foreground" /> Client attachment
              </a>
            )}
          </Panel>

          {job.required_skills.length > 0 && (
            <Panel title="Skills required">
              <div className="flex flex-wrap gap-2">
                {job.required_skills.map((s) => {
                  const has = mySkillIds.includes(s.id);
                  return (
                    <Tag key={s.id} tone={has ? "success" : "neutral"}>
                      {has && <CheckCircle2 className="h-3 w-3" />}
                      {s.name}
                    </Tag>
                  );
                })}
              </div>
            </Panel>
          )}
        </div>
      </div>

      {/* ---------- Dialogs ---------- */}
      <Dialog open={dialog === "bid"} onOpenChange={(o) => !o && !submitting && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Place your bid</DialogTitle>
            <DialogDescription>
              Client budget {fmt(job.budget_min)} to {fmt(job.budget_max)}. Bids are placed in KES.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={placeBid} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="price" className="text-[13px] font-medium">Your price (KES)</Label>
                <Input id="price" type="number" inputMode="decimal" min="1" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} className={fieldCls} />
                {currency !== "KES" && bidPrice > 0 && (
                  <p className="text-xs tabular-nums text-muted-foreground">≈ {fmt(bidPrice)}</p>
                )}
                {bidPrice > Number(job.budget_max) && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">Above the client&apos;s budget. Lower bids score better.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="days" className="text-[13px] font-medium">Delivery (days)</Label>
                <Input id="days" type="number" inputMode="numeric" min="1" required value={days} onChange={(e) => setDays(e.target.value)} className={fieldCls} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pitch" className="text-[13px] font-medium">Short pitch</Label>
              <Textarea id="pitch" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why are you the right person for this job?" className="min-h-[90px] rounded-lg" />
            </div>
            <Button type="submit" disabled={submitting} className="h-10 w-full rounded-lg font-semibold">
              {submitting ? "Placing bid…" : `Bid now · ${pluralize(job.pass_cost, "pass", "passes")}`}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "deliver"} onOpenChange={(o) => !o && !submitting && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your work</DialogTitle>
            <DialogDescription>The client will review it and approve or ask for changes.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitDelivery} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[13px] font-medium">Message to client</Label>
              <Textarea required value={deliveryText} onChange={(e) => setDeliveryText(e.target.value)} placeholder="Here is the completed work…" className="rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[13px] font-medium">File (optional, max {MAX_FILE_MB}MB)</Label>
              {deliveryFile ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3.5 py-2.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{deliveryFile.name}</span>
                  </span>
                  <button type="button" onClick={() => setDeliveryFile(null)} aria-label="Remove file" className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed py-5 text-sm text-muted-foreground transition hover:border-primary/50 hover:text-primary">
                  <Paperclip className="h-4 w-4" /> PDF, DOC, PPT or image
                  <input type="file" className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
                </label>
              )}
            </div>
            <Button type="submit" disabled={submitting} className="h-10 w-full rounded-lg font-semibold">
              <Send className="mr-1.5 h-4 w-4" />
              {submitting ? "Submitting…" : "Submit delivery"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "survey"} onOpenChange={(o) => !o && !submitting && setDialog(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{job.title}</DialogTitle>
            <DialogDescription>
              {Object.keys(answers).length} of {questions.length} answered
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitSurvey} className="space-y-6">
            {questions.map((q, idx) => (
              <fieldset key={q.id} className="space-y-2">
                <legend className="mb-2 text-sm font-semibold">
                  {idx + 1}. {q.question}
                </legend>
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <label
                      key={opt}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition",
                        selected ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                      )}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt}
                        checked={selected}
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                        className="h-4 w-4 accent-[#6B4EFF]"
                      />
                      {opt}
                    </label>
                  );
                })}
              </fieldset>
            ))}
            <Button type="submit" disabled={submitting || !answeredAll} className="h-10 w-full rounded-lg font-semibold">
              {submitting ? "Submitting…" : "Submit survey"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}