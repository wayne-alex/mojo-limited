"use client";

import { ReactNode, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, ChevronRight, LayoutList, Plus, PlusCircle, UserCircle, Wallet, type LucideIcon } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useWallet } from "@/hooks/use-wallet";
import { useCurrency } from "@/lib/currency";
import { NotificationBell } from "@/components/notification-bell";
import { CurrencySwitch } from "@/components/worker/currency-switch";
import { Logo } from "@/components/logo";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  match?: (p: string) => boolean;
}

const NAV: Item[] = [
  {
    href: "/client/dashboard",
    label: "My jobs",
    icon: LayoutList,
    match: (p) => p.startsWith("/client/dashboard") || (p.startsWith("/client/jobs/") && p !== "/client/jobs/new"),
  },
  { href: "/client/jobs/new", label: "Post a job", icon: PlusCircle },
  { href: "/client/wallet", label: "Wallet", icon: Wallet },
];
const PROFILE: Item = { href: "/client/profile", label: "Profile", icon: UserCircle };

const isActive = (i: Item, p: string) => (i.match ? i.match(p) : p === i.href || p.startsWith(`${i.href}/`));

export function ClientShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { wallet } = useWallet();
  const { fmt } = useCurrency();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace("/login");
    if (user.role !== "client") return router.replace(`/${user.role}/dashboard`);
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Logo className="h-10 animate-pulse" />
      </div>
    );
  }

  const cp = user.client_profile;
  const current = [...NAV, PROFILE].find((i) => isActive(i, pathname));

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-[#14121C] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <Link href="/client/dashboard" className="flex items-center gap-3 px-6 pb-8 pt-7">
          <Logo className="h-8" />
          <span className="font-heading text-lg font-semibold tracking-tight">Mojo</span>
        </Link>

        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-white/10 font-medium text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#8A72FF]" />}
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="m-3 space-y-3 rounded-xl border border-white/10 p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">Jobs posted</p>
              <p className="font-heading text-3xl font-semibold leading-none tabular-nums">{cp?.jobs_posted ?? 0}</p>
            </div>
            {cp?.is_verified && (
              <p className="flex items-center gap-1 text-xs text-white/60">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" /> Verified
              </p>
            )}
          </div>
          <Link href="/client/profile" className="group flex items-center gap-3 border-t border-white/10 pt-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6B4EFF] text-xs font-semibold">
              {initials(user.username)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{cp?.business_name || user.username}</span>
              <span className="block text-xs text-white/50">Profile & settings</span>
            </span>
            <ChevronRight className="h-4 w-4 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white/70" />
          </Link>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur-xl sm:px-8">
          <Link href="/client/dashboard" className="flex items-center gap-2 lg:hidden">
            <Logo className="h-7" />
          </Link>
          <p className="hidden text-sm font-medium text-muted-foreground lg:block">{current?.label}</p>

          <div className="flex items-center gap-1.5">
            <CurrencySwitch />
            {wallet?.client && (
              <Link
                href="/client/wallet"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold tabular-nums text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Wallet balance"
              >
                <Wallet className="h-3.5 w-3.5" />
                {fmt(wallet.client.available)}
              </Link>
            )}
            <Link
              href="/client/jobs/new"
              className="hidden h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-90 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" /> Post job
            </Link>
            <NotificationBell />
            <Link
              href="/client/profile"
              aria-label="Open profile"
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#14121C] text-xs font-semibold text-white ring-offset-background transition hover:ring-2 hover:ring-primary hover:ring-offset-2 dark:bg-primary"
            >
              {initials(user.username)}
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-8 lg:pb-14">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {[...NAV, PROFILE].map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}