"use client";

import Link from "next/link";
import { Briefcase, Compass, Ticket, Wallet } from "lucide-react";
import { AppShell, type NavItem } from "@/components/app-shell";
import { useWallet } from "@/hooks/use-wallet";

const NAV: NavItem[] = [
  {
    href: "/worker/dashboard",
    label: "Find work",
    icon: Compass,
    also: (p) => p.startsWith("/worker/jobs/"),
  },
  { href: "/worker/my-jobs", label: "My jobs", icon: Briefcase },
  { href: "/worker/wallet", label: "Wallet", icon: Wallet },
];

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  const { wallet } = useWallet();
  return (
    <AppShell
      role="worker"
      nav={NAV}
      chip={
        wallet?.pass && (
          <Link
            href="/worker/wallet"
            className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm transition hover:bg-muted/70"
          >
            <Ticket className="h-4 w-4 text-primary" />
            <b>{wallet.pass.available}</b>
            <span className="hidden text-muted-foreground sm:inline">passes</span>
          </Link>
        )
      }
    >
      {children}
    </AppShell>
  );
}