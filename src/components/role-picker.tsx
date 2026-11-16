"use client";

import { Briefcase, Coins, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type PickRole = "worker" | "client";

const OPTIONS: { value: PickRole; title: string; text: string; icon: LucideIcon }[] = [
  { value: "worker", title: "Worker", text: "Find jobs and earn", icon: Coins },
  { value: "client", title: "Client", text: "Post jobs, hire talent", icon: Briefcase },
];

export function RolePicker({
  value,
  onChange,
}: {
  value: PickRole;
  onChange: (v: PickRole) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Account type" className="grid grid-cols-2 gap-3">
      {OPTIONS.map(({ value: v, title, text, icon: Icon }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition",
              active
                ? "border-primary bg-primary/5 ring-4 ring-primary/10"
                : "bg-background hover:border-primary/40 hover:bg-muted/50",
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg",
                active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-muted-foreground">{text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}