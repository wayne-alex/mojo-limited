import type { BidStatus, JobStatus, WithdrawalStatus } from "./types";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

/** Tailwind classes per tone: soft background + readable text, light & dark. */
export const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  danger: "bg-red-500/10 text-red-600 dark:text-red-400",
};

export const JOB_STATUS: Record<JobStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  open: { label: "Open for bids", tone: "info" },
  bid_accepted: { label: "Bid accepted", tone: "info" },
  in_progress: { label: "In progress", tone: "warning" },
  delivered: { label: "Delivered", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  disputed: { label: "Disputed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const BID_STATUS: Record<BidStatus, { label: string; tone: Tone }> = {
  submitted: { label: "Submitted", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  rejected: { label: "Not selected", tone: "neutral" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
};

export const WITHDRAWAL_STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  requested: { label: "Requested", tone: "info" },
  processing: { label: "Processing", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
};