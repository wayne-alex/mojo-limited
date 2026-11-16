import { Sparkles, Star, Clock, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/page-kit";
import { cn } from "@/lib/utils";
import { money, initials, pluralize } from "@/lib/format";
import type { BidWithBreakdown } from "@/lib/types";

interface BidCardProps {
  bid: BidWithBreakdown;
  recommended?: boolean;
  onAccept?: (bidId: string) => void;
  accepting?: boolean;
}

export function BidCard({ bid, recommended, onAccept, accepting }: BidCardProps) {
  const score = Number.parseFloat(bid.score_total);
  const breakdown = Object.entries(bid.score_breakdown ?? {}).slice(0, 4);

  return (
    <div
      className={cn(
        "relative rounded-2xl border bg-card p-5 shadow-sm transition hover:shadow-md",
        recommended && "border-primary/60 ring-4 ring-primary/10",
      )}
    >
      {recommended && (
        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow">
          <Sparkles className="h-3 w-3" /> Recommended
        </span>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {initials(bid.worker_username)}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate font-semibold">{bid.worker_username}</p>
              <Pill tone="info">Level {bid.worker_level}</Pill>
            </div>
            <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {bid.worker_rating}
              </span>
              <span className="inline-flex items-center gap-1">
                <BadgeCheck className="h-3.5 w-3.5" /> {pluralize(bid.worker_completed, "job")} done
              </span>
            </p>
          </div>
        </div>

        <div className="shrink-0 rounded-xl bg-primary/10 px-3 py-1.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-primary/70">Score</p>
          <p className="text-lg font-bold leading-tight text-primary">
            {Number.isNaN(score) ? bid.score_total : score.toFixed(1)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <p className="text-2xl font-bold tracking-tight">{money(bid.price)}</p>
        <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> {pluralize(bid.delivery_days, "day")}
        </p>
      </div>

      {bid.message && (
        <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm leading-relaxed">{bid.message}</p>
      )}

      {breakdown.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {breakdown.map(([k, v]) => (
            <span key={k} className="rounded-md bg-muted px-2 py-0.5 text-[11px] capitalize text-muted-foreground">
              {k.replace(/_/g, " ")} · {Math.round(v * 100) / 100}
            </span>
          ))}
        </div>
      )}

      {onAccept && (
        <Button
          className="mt-4 h-11 w-full rounded-xl font-semibold"
          onClick={() => onAccept(bid.id)}
          disabled={accepting}
        >
          {accepting ? "Accepting…" : "Accept this bid"}
        </Button>
      )}
    </div>
  );
}