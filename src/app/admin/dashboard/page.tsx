"use client";

import { useDashboard, useRevenue } from "@/hooks/use-admin";
import { money } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboardPage() {
  const { data: metrics, isLoading } = useDashboard();
  const { data: revenue } = useRevenue();

  if (isLoading) {
    return <p className="py-12 text-center text-muted-foreground">Loading metrics…</p>;
  }
  if (!metrics) {
    return <p className="py-12 text-center text-muted-foreground">No data available.</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <p className="text-sm text-muted-foreground">Real-time metrics across Mojo.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Escrow Held</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{money(metrics.escrow_held_total)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Locked in active jobs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Fees Earned</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{money(metrics.fees_earned_total)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Platform revenue</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Payouts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{money(metrics.payouts_pending)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Worker earnings in 48h hold</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{metrics.active_jobs}</p>
            <p className="mt-1 text-xs text-muted-foreground">Open, in-progress, or delivered</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Community</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Workers</span>
              <Badge variant="secondary" className="text-lg">{metrics.users.workers}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Clients</span>
              <Badge variant="secondary" className="text-lg">{metrics.users.clients}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Lifetime Fees</span>
              <span className="font-bold">{money(revenue?.total_fees_lifetime)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Pass Sales</span>
              <span className="font-bold">{money(revenue?.pass_sales_lifetime)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {metrics.open_disputes > 0 && (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <p className="font-semibold">⚠️ {metrics.open_disputes} Open Disputes</p>
          <p className="text-sm">Review them in the disputes queue.</p>
        </div>
      )}
    </div>
  );
}