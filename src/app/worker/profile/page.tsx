"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, LogOut, Star } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { initials } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Tag, UnderlineTabs } from "@/components/worker/ui";
import {
  AccountSection,
  PayoutsSection,
  PreferencesSection,
  SecuritySection,
  TransactionsSection,
} from "@/components/worker/profile-sections";

type Tab = "account" | "security" | "payouts" | "preferences" | "transactions";
const TABS: { id: Tab; label: string }[] = [
  { id: "account", label: "Account" },
  { id: "security", label: "Security" },
  { id: "payouts", label: "Payouts" },
  { id: "preferences", label: "Preferences" },
  { id: "transactions", label: "Transactions" },
];

export default function WorkerProfilePage() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("account");

  // Deep links like /worker/profile#transactions
  useEffect(() => {
    const h = window.location.hash.replace("#", "") as Tab;
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);

  function change(t: Tab) {
    setTab(t);
    window.history.replaceState(null, "", `#${t}`);
  }

  if (!user) return null;
  const wp = user.worker_profile;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#14121C] text-lg font-semibold text-white dark:bg-primary">
            {initials(wp?.full_name || user.username)}
          </span>
          <div>
            <h1 className="font-heading text-2xl font-semibold tracking-tight">{wp?.full_name || user.username}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>@{user.username}</span>
              <Tag tone="info">Level {wp?.level ?? 1}</Tag>
              {user.is_verified && (
                <Tag tone="success">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </Tag>
              )}
              {wp && (
                <span className="inline-flex items-center gap-1 text-xs">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {Number(wp.avg_rating).toFixed(1)} · {wp.completed_jobs} jobs
                </span>
              )}
            </div>
          </div>
        </div>
        <Button variant="outline" onClick={logout} className="h-9 rounded-lg">
          <LogOut className="mr-2 h-4 w-4" /> Log out
        </Button>
      </header>

      <UnderlineTabs tabs={TABS} value={tab} onChange={change} />

      <div className="max-w-3xl">
        {tab === "account" && <AccountSection />}
        {tab === "security" && <SecuritySection />}
        {tab === "payouts" && <PayoutsSection />}
        {tab === "preferences" && <PreferencesSection />}
        {tab === "transactions" && <TransactionsSection />}
      </div>
    </div>
  );
}