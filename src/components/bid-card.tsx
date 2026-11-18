"use client";

import { BadgeCheck, Clock, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/worker/ui";
import { useCurrency } from "@/lib/currency";
import { cn } from "@/lib/utils";
import { initials, pluralize } from "@/lib/format";
import type { BidWithBreakdown } from "@/lib/types";

interface BidCardProps {
  bid: BidWithBreakdown;
  recommended?: boolean;
  onAccept?: (bidId: string) => void;
  accepting?: boolean;
}

export function BidCard({ bid, recommended, onAccept, accepting }: BidCardProps) {
  const { fmt } = useCurrency();
  const score = Number.parseFloat(bid.score_total);
  const breakdown = Object.entries(bid.score_breakdown ?? {}).slice(0, 4);

  return (
    <div className={cn("rounded-xl border bg-card p-5", recommended && "border-primary/60 ring-1 ring-primary/30")}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {initials(bid.worker_username)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-semibold">{bid.worker_username}</p>
              <Tag tone="info">Level {bid.worker_level}</Tag>
              {recommended && <Tag tone="success">Recommended</Tag>}
            </div>
            <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {bid.worker_rating}
              </span>
              <span className="inline-flex items-center gap-1">
                <BadgeCheck className="h-3 w-3" /> {pluralize(bid.worker_completed, "job")} done
              </span>
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Match score</p>
          <p className="font-heading text-xl font-semibold tabular-nums text-primary">
            {Number.isNaN(score) ? bid.score_total : score.toFixed(1)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-baseline gap-3 border-t pt-4">
        <p className="font-heading text-2xl font-semibold tabular-nums tracking-tight">{fmt(bid.price)}</p>
        <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> {pluralize(bid.delivery_days, "day")}
        </p>
      </div>

      {bid.message && (
        <p className="mt-3 border-l-2 pl-3 text-sm leading-relaxed text-muted-foreground">{bid.message}</p>
      )}

      {breakdown.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] capitalize text-muted-foreground">
          {breakdown.map(([k, v]) => (
            <span key={k}>
              {k.replace(/_/g, " ")} <span className="tabular-nums text-foreground">{Math.round(v * 100) / 100}</span>
            </span>
          ))}
        </p>
      )}

      {onAccept && (
        <Button className="mt-4 h-10 w-full rounded-lg font-semibold" onClick={() => onAccept(bid.id)} disabled={accepting}>
          {accepting ? "Accepting…" : "Accept this bid"}
        </Button>
      )}
    </div>
  );
}