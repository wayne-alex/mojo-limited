"use client";

import { useMemo, useState } from "react";
import { Compass, Lock, Search } from "lucide-react";
import { useFeed } from "@/hooks/use-jobs";
import { useAuth } from "@/providers/auth-provider";
import { JobCard } from "@/components/job-card";
import { EmptyState, PageHeader, Pill, Skeleton } from "@/components/page-kit";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Filter = "all" | "available" | "bid";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All jobs" },
  { id: "available", label: "Available to me" },
  { id: "bid", label: "I've bid" },
];

export default function WorkerFeedPage() {
  const { user } = useAuth();
  const { jobs, isLoading } = useFeed();
  const [filter, setFilter] = useState<Filter>("available");
  const [query, setQuery] = useState("");

  const level = user?.worker_profile?.level ?? 1;
  const lockedCount = jobs.filter((j) => j.locked).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (filter === "available" && j.locked) return false;
        if (filter === "bid" && !j.already_bid) return false;
        if (!q) return true;
        return (
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.required_skills.some((s) => s.name.toLowerCase().includes(q))
        );
      })
      // Jobs you can actually bid on first.
      .sort((a, b) => Number(a.locked) - Number(b.locked));
  }, [jobs, filter, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find work"
        description={`${jobs.length} open job${jobs.length === 1 ? "" : "s"} right now`}
        action={<Pill tone="info">You&apos;re Level {level}</Pill>}
      />

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, skill or keyword"
          className="h-11 rounded-xl pl-10"
        />
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-sm transition",
              filter === f.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={query ? "No jobs match your search" : "No jobs here yet"}
          text={
            filter === "available" && lockedCount > 0
              ? `${lockedCount} job${lockedCount === 1 ? " is" : "s are"} locked until you level up or add skills. Switch to "All jobs" to preview them.`
              : "New jobs appear all the time. Check back soon."
          }
        />
      ) : (
        <div className="grid gap-3">
          {visible.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      {!isLoading && filter === "available" && lockedCount > 0 && visible.length > 0 && (
        <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> {lockedCount} more job{lockedCount === 1 ? "" : "s"} locked. See &quot;All jobs&quot;.
        </p>
      )}
    </div>
  );
}