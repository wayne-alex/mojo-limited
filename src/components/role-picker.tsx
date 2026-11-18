"use client";

import { Briefcase, Coins, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type PickRole = "worker" | "client";

const OPTIONS: { value: PickRole; title: string; text: string; icon: LucideIcon }[] = [
  { value: "worker", title: "I want to work", text: "Bid on jobs and get paid to M-Pesa.", icon: Coins },
  { value: "client", title: "I want to hire", text: "Post jobs and pay when you approve.", icon: Briefcase },
];

export function RolePicker({ value, onChange }: { value: PickRole; onChange: (v: PickRole) => void }) {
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
              "flex flex-col items-start gap-3 rounded-lg border p-3.5 text-left transition",
              active ? "border-primary bg-primary/5" : "hover:border-foreground/30",
            )}
          >
            <Icon className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} strokeWidth={1.75} />
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}