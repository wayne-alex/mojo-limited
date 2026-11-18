"use client";

import { useMemo, useState } from "react";
import { Compass, Search } from "lucide-react";
import { useFeed } from "@/hooks/use-jobs";
import { useWallet } from "@/hooks/use-wallet";
import { useAuth } from "@/providers/auth-provider";
import { passes } from "@/lib/format";
import { JobCard } from "@/components/job-card";
import { Skeleton } from "@/components/page-kit";
import { EmptyNote, PageHead, Panel, StatStrip, UnderlineTabs } from "@/components/worker/ui";

type Filter = "available" | "all" | "bid";

export default function WorkerFeedPage() {
  const { user } = useAuth();
  const { jobs, isLoading } = useFeed();
  const { wallet } = useWallet();
  const [filter, setFilter] = useState<Filter>("available");
  const [query, setQuery] = useState("");

  const level = user?.worker_profile?.level ?? 1;
  const available = jobs.filter((j) => !j.locked).length;
  const bidCount = jobs.filter((j) => j.already_bid).length;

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
      .sort((a, b) => Number(a.locked) - Number(b.locked));
  }, [jobs, filter, query]);

  return (
    <div className="space-y-6">
      <PageHead
        eyebrow="Marketplace"
        title="Find work"
        description="Jobs matched to your level and skills. Bid with passes, get hired, get paid to M-Pesa."
      />

      <StatStrip
        items={[
          { label: "Open jobs", value: isLoading ? "–" : jobs.length },
          { label: "You can bid on", value: isLoading ? "–" : available },
          { label: "Your level", value: level },
          { label: "Passes", value: wallet?.pass ? passes(wallet.pass.available) : "–" },
        ]}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-1 basis-80">
            <UnderlineTabs
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: "available", label: "Available to me", count: available },
                { id: "all", label: "All jobs", count: jobs.length },
                { id: "bid", label: "My bids", count: bidCount },
              ]}
            />
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search jobs"
              className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
          </div>
        </div>

        <Panel flush>
          {isLoading ? (
            <div className="space-y-px p-5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="mb-3 h-16" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <EmptyNote
              icon={Compass}
              title={query ? "No jobs match your search" : "Nothing here right now"}
              text={
                filter === "available" && jobs.length > available
                  ? `${jobs.length - available} more jobs need a higher level or extra skills. Open "All jobs" to preview them.`
                  : "New jobs are posted all the time. Check back soon."
              }
            />
          ) : (
            <div className="divide-y">
              {visible.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}