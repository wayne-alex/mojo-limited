"use client";

import { useDisputeQueue } from "@/hooks/use-admin";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default function AdminDisputesPage() {
  const { disputes, isLoading } = useDisputeQueue();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Disputes</h1>
      <p className="text-muted-foreground">Manage escalated jobs and resolve conflicts.</p>

      {isLoading ? (
        <p>Loading…</p>
      ) : disputes.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
          No open disputes. Great!
        </div>
      ) : (
        <div className="grid gap-4">
          {disputes.map((d: any) => (
            <div key={d.id} className="rounded-xl border bg-card p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold">Job ID: {d.job_id.split("-")[0]}…</p>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{d.reason}</p>
              </div>
              <div className="flex gap-4 items-center">
                <Badge>{d.status}</Badge>
                {/* You would normally link to an admin detail view here */}
                <Button variant="outline" size="sm">Review</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}