"use client";

import { useMemo, useState } from "react";
import { Receipt } from "lucide-react";
import { useTransactions } from "@/hooks/use-transactions";
import { useCurrency } from "@/lib/currency";
import { TX_META, type Transaction } from "@/lib/transactions";
import { EmptyNote, Segmented, StatusDot } from "@/components/worker/ui";
import { Skeleton } from "@/components/page-kit";
import { cn } from "@/lib/utils";

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" });
};
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });

function Row({ tx }: { tx: Transaction }) {
  const { fmt } = useCurrency();
  const meta = TX_META[tx.kind];
  const Icon = meta.icon;
  const failed = tx.status === "failed";
  return (
    <li className="flex items-center gap-4 px-5 py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{tx.description || meta.label}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {meta.label} · {timeOf(tx.created_at)}
          {tx.reference ? ` · ${tx.reference}` : ""}
        </p>
      </div>
      <div className="text-right">
        <p
          className={cn(
            "text-sm font-semibold tabular-nums",
            failed && "text-muted-foreground line-through",
            !failed && meta.credit && "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {meta.credit ? "+" : "−"}
          {fmt(tx.amount)}
        </p>
        {tx.status !== "completed" && (
          <div className="mt-0.5 flex justify-end">
            <StatusDot tone={failed ? "danger" : "warning"}>{failed ? "Failed" : "Pending"}</StatusDot>
          </div>
        )}
      </div>
    </li>
  );
}

export function TransactionList({ limit, filters = true }: { limit?: number; filters?: boolean }) {
  const { transactions, isLoading, available } = useTransactions();
  const [flow, setFlow] = useState<"all" | "in" | "out">("all");

  const groups = useMemo(() => {
    const list = [...transactions]
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
      .filter((t) => flow === "all" || (flow === "in") === TX_META[t.kind].credit)
      .slice(0, limit);
    const map = new Map<string, Transaction[]>();
    for (const t of list) {
      const k = dayLabel(t.created_at);
      map.set(k, [...(map.get(k) ?? []), t]);
    }
    return [...map.entries()];
  }, [transactions, flow, limit]);

  if (isLoading) {
    return (
      <div className="space-y-2 p-5">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  }

  if (!available || transactions.length === 0) {
    return (
      <EmptyNote
        icon={Receipt}
        title="No transactions yet"
        text="Job payments, withdrawals and pass purchases will be listed here."
      />
    );
  }

  return (
    <div>
      {filters && (
        <div className="border-b px-5 py-3">
          <Segmented
            value={flow}
            onChange={setFlow}
            options={[
              { id: "all", label: "All" },
              { id: "in", label: "Money in" },
              { id: "out", label: "Money out" },
            ]}
          />
        </div>
      )}
      {groups.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        groups.map(([label, items]) => (
          <div key={label}>
            <p className="bg-muted/40 px-5 py-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {label}
            </p>
            <ul className="divide-y">
              {items.map((t) => (
                <Row key={t.id} tx={t} />
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}