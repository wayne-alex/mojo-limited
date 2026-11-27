"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  Hourglass,
  Lock,
  Paperclip,
  ScanSearch,
  Send,
  ShieldCheck,
} from "lucide-react";
import { api, extractError } from "@/lib/api";
import { useJob } from "@/hooks/use-jobs";
import { useAuth } from "@/providers/auth-provider";
import { money, deadlineText, timeLeft, pluralize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { JobStatusBadge, PageHeader, Pill, Skeleton } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import type { JobStatus, SurveyQuestion } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STEPS: { label: string; statuses: JobStatus[] }[] = [
  { label: "Posted", statuses: ["draft", "open"] },
  { label: "Hired", statuses: ["bid_accepted"] },
  { label: "Working", statuses: ["in_progress"] },
  { label: "Delivered", statuses: ["delivered"] },
  { label: "Done", statuses: ["completed"] },
];

function Progress({ status }: { status: JobStatus }) {
  const current = STEPS.findIndex((s) => s.statuses.includes(status));
  if (current < 0) return null;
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
            <span className={cn("text-[11px]", i <= current ? "font-medium" : "text-muted-foreground")}>
              {s.label}
            </span>
          </span>
          {i < STEPS.length - 1 && (
            <span className={cn("mx-1 mb-5 h-0.5 flex-1 rounded", i < current ? "bg-primary" : "bg-muted")} />
          )}
        </li>
      ))}
    </ol>
  );
}

export default function WorkerJobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const { job, isLoading, mutate } = useJob(id);

  const [openBid, setOpenBid] = useState(false);
  const [price, setPrice] = useState("");
  const [days, setDays] = useState("3");
  const [message, setMessage] = useState("");

  const [openDeliver, setOpenDeliver] = useState(false);
  const [deliveryText, setDeliveryText] = useState("");
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null);

  const [surveyAnswers, setSurveyAnswers] = useState<Record<number, string>>({});
  const [openSurvey, setOpenSurvey] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-20" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (!job) return <p className="py-16 text-center text-muted-foreground">Job not found.</p>;

  const myBid = job.my_bid;
  const isAccepted = myBid?.status === "accepted";
  const isDelivered = job.status === "delivered";
  const isCompleted = job.status === "completed";
  const isInProgress = job.status === "in_progress";
  const isSurvey = job.job_type === "survey";

  const myLevel = user?.worker_profile?.level ?? 1;
  const mySkillIds = user?.worker_profile?.skills.map((s) => s.id) ?? [];
  const requiredIds = job.required_skills.map((s) => s.id);
  const missingLevel = myLevel < job.min_level;
  const missingSkills = requiredIds.some((sk) => !mySkillIds.includes(sk));
  const locked = missingLevel || missingSkills;

  async function placeBid(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/api/jobs/${id}/bids/`, {
        price,
        delivery_days: parseInt(days, 10),
        message,
      });
      toast.success("Bid placed.");
      setOpenBid(false);
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDelivery(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData();
    fd.append("delivery_text", deliveryText);
    if (deliveryFile) fd.append("delivery_file", deliveryFile);
    try {
      await api.post(`/api/jobs/${id}/deliver/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Delivery submitted.");
      setOpenDeliver(false);
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function submitSurvey(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/api/jobs/${id}/submit-survey/`, { answers: surveyAnswers });
      toast.success("Survey submitted.");
      setOpenSurvey(false);
      mutate();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/worker/dashboard"
        backLabel="Job Feed"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {job.title}
            <Pill tone={isSurvey ? "info" : "default"}>{isSurvey ? "Survey" : "Freelance"}</Pill>
            <JobStatusBadge status={job.status} />
          </span>
        }
        description={`Posted by ${job.client_username} · Deadline ${deadlineText(job.deadline)}`}
      />

      <div className="rounded-2xl border bg-card px-5 pb-3 pt-5 shadow-sm">
        <Progress status={job.status} />
        {job.status === "disputed" && (
          <p className="flex items-center gap-2 pb-2 text-sm text-red-600 dark:text-red-400">
            <AlertTriangle className="h-4 w-4" /> In dispute. Admin review in progress.
          </p>
        )}
        {job.status === "cancelled" && (
          <p className="pb-2 text-sm text-muted-foreground">Job was cancelled.</p>
        )}
      </div>

      {!job.allow_ai && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-500/10 p-4 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">AI content is not accepted</p>
            <p className="text-sm opacity-90">
              This client requires human-written work. Submitting AI content may result in
              rejection and a lower rating.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{job.description}</p>

        {job.attachment && (
          <a
            href={job.attachment}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm transition hover:bg-muted"
          >
            <Paperclip className="h-4 w-4 text-primary" /> Client attachment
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
            <dt className="text-xs text-muted-foreground">Bid cost</dt>
            <dd className="mt-0.5 text-sm font-semibold">{pluralize(job.pass_cost, "pass")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Total bids</dt>
            <dd className="mt-0.5 text-sm font-semibold">{job.bid_count}</dd>
          </div>
          {isSurvey ? (
            <div>
              <dt className="text-xs text-muted-foreground">Questions</dt>
              <dd className="mt-0.5 text-sm font-semibold">{job.survey_questions?.length ?? 0}</dd>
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

      {myBid && (
        <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Your bid</h2>
            <Pill tone={myBid.status === "accepted" ? "success" : "info"}>{myBid.status}</Pill>
          </div>
          <p className="mt-2 text-2xl font-bold">{money(myBid.price)}</p>
          <p className="text-sm text-muted-foreground">Delivery in {pluralize(myBid.delivery_days, "day")}</p>
          {myBid.message && <p className="mt-3 rounded-lg bg-muted/50 p-3 text-sm">{myBid.message}</p>}
        </div>
      )}

      {/* SURVEY */}
      {isSurvey && isAccepted && isInProgress && (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-indigo-500/10 p-6 text-center text-indigo-700 dark:text-indigo-300">
          <CheckCircle2 className="h-9 w-9" />
          <div>
            <p className="font-semibold">Survey ready</p>
            <p className="text-sm opacity-80">
              Answer the questions to complete the task. Low accuracy may be flagged as bot behavior.
            </p>
          </div>
          <Dialog open={openSurvey} onOpenChange={setOpenSurvey}>
            <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{job.title}</DialogTitle>
                <DialogDescription>Answer every question carefully.</DialogDescription>
              </DialogHeader>
              <form onSubmit={submitSurvey} className="space-y-5">
                {job.survey_questions?.map((q: SurveyQuestion, idx: number) => (
                  <div key={q.id} className="space-y-2 border-b pb-4 last:border-0">
                    <Label className="text-[13px]">
                      {idx + 1}. {q.question}
                    </Label>
                    {q.type === "multiple_choice" &&
                      q.options?.map((opt: string) => (
                        <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={surveyAnswers[q.id] === opt}
                            onChange={(e) =>
                              setSurveyAnswers({ ...surveyAnswers, [q.id]: e.target.value })
                            }
                            className="h-4 w-4"
                            required
                          />
                          {opt}
                        </label>
                      ))}
                  </div>
                ))}
                <Button type="submit" className="h-11 w-full rounded-xl font-semibold" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit survey"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button
            className="h-11 w-full rounded-xl bg-indigo-600 font-semibold hover:bg-indigo-700"
            onClick={() => setOpenSurvey(true)}
          >
            <Send className="mr-1.5 h-4 w-4" /> Start survey
          </Button>
        </div>
      )}

      {isSurvey && isDelivered && (
        <div className="flex items-center gap-4 rounded-2xl bg-amber-500/10 p-5 text-amber-700 dark:text-amber-300">
          <Hourglass className="h-8 w-8 shrink-0" />
          <div>
            <p className="font-semibold">Survey submitted</p>
            <p className="text-sm opacity-80">Waiting for the client to review and approve.</p>
          </div>
        </div>
      )}

      {/* FREELANCE */}
      {!isSurvey && isAccepted && isInProgress && (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-blue-500/10 p-6 text-center text-blue-700 dark:text-blue-300">
          <CheckCircle2 className="h-9 w-9" />
          <div>
            <p className="font-semibold">You got the job</p>
            <p className="text-sm opacity-80">Submit your work when it's ready.</p>
          </div>
          <Dialog open={openDeliver} onOpenChange={setOpenDeliver}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Submit your work</DialogTitle>
                <DialogDescription>Attach a file and add a message for the client.</DialogDescription>
              </DialogHeader>
              <form onSubmit={submitDelivery} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[13px]">Message</Label>
                  <Textarea
                    value={deliveryText}
                    onChange={(e) => setDeliveryText(e.target.value)}
                    placeholder="Here is the completed work…"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[13px]">File (max 2MB · pdf, doc, ppt, image)</Label>
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
                    onChange={(e) => setDeliveryFile(e.target.files?.[0] || null)}
                  />
                </div>
                <Button type="submit" className="h-11 w-full rounded-xl font-semibold" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit delivery"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button
            className="h-11 w-full rounded-xl bg-blue-600 font-semibold hover:bg-blue-700"
            onClick={() => setOpenDeliver(true)}
          >
            <FileText className="mr-1.5 h-4 w-4" /> Submit work
          </Button>
        </div>
      )}

      {!isSurvey && isDelivered && (
        <div className="flex items-center gap-4 rounded-2xl bg-amber-500/10 p-5 text-amber-700 dark:text-amber-300">
          <Hourglass className="h-8 w-8 shrink-0" />
          <div>
            <p className="font-semibold">Work submitted</p>
            <p className="text-sm opacity-80">Waiting for the client to review and approve.</p>
          </div>
        </div>
      )}

      {isCompleted && (
        <div className="flex flex-col items-center rounded-2xl bg-emerald-500/10 p-8 text-center text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-10 w-10" />
          <p className="mt-3 text-lg font-semibold">Job completed</p>
          <p className="text-sm opacity-80">
            Funds are on their way to your available balance (48h hold).
          </p>
        </div>
      )}

      {!myBid && job.status === "open" && locked && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card p-8 text-center">
          <Lock className="h-8 w-8 text-muted-foreground" />
          <p className="font-semibold">
            {missingLevel
              ? `Requires level ${job.min_level} — you're level ${myLevel}`
              : "You're missing required skills"}
          </p>
          {missingSkills && (
            <p className="text-sm text-muted-foreground">
              Required: {job.required_skills.map((s) => s.name).join(", ")}
            </p>
          )}
        </div>
      )}

      {!myBid && job.status === "open" && !locked && (
        <Dialog open={openBid} onOpenChange={setOpenBid}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Place your bid</DialogTitle>
              <DialogDescription>
                Bidding costs {pluralize(job.pass_cost, "pass")} and is deducted immediately.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={placeBid} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-[13px]">Price (KES)</Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Delivery time (days)</Label>
                <Input
                  type="number"
                  min="1"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px]">Short pitch</Label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Why should you get this job?"
                />
              </div>
              <Button type="submit" className="h-11 w-full rounded-xl font-semibold" disabled={submitting}>
                {submitting ? "Placing…" : `Bid · costs ${pluralize(job.pass_cost, "pass")}`}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {!myBid && job.status === "open" && !locked && (
        <Button
          className="h-11 w-full rounded-xl font-semibold"
          onClick={() => setOpenBid(true)}
        >
          Place a bid · costs {pluralize(job.pass_cost, "pass")}
        </Button>
      )}
    </div>
  );
}