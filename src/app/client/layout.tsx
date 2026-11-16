"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, LogOut, PlusCircle, Wallet, type LucideIcon } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { NotificationBell } from "@/components/notification-bell";
import { Logo } from "@/components/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWallet } from "@/hooks/use-wallet";
import { initials, moneyShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/client/dashboard", label: "My Jobs", icon: LayoutDashboard },
  { href: "/client/jobs/new", label: "Post a Job", icon: PlusCircle },
  { href: "/client/wallet", label: "Wallet", icon: Wallet },
];

function isActive(href: string, pathname: string) {
  if (href === "/client/dashboard") {
    return (
      pathname.startsWith("/client/dashboard") ||
      (pathname.startsWith("/client/jobs/") && pathname !== "/client/jobs/new")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { wallet } = useWallet();

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace("/login");
    if (user.role !== "client") return router.replace(`/${user.role}/dashboard`);
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Logo className="h-12 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link href="/client/dashboard" className="flex items-center gap-2.5">
              <Logo className="h-8" />
              <span className="text-lg font-semibold tracking-tight">Mojo</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {NAV.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition",
                    isActive(href, pathname)
                      ? "bg-primary/10 font-semibold text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {wallet?.client && (
              <Link
                href="/client/wallet"
                className="hidden items-center gap-2 rounded-xl bg-muted px-3 py-2 text-sm transition hover:bg-muted/70 sm:flex"
              >
                <Wallet className="h-4 w-4 text-primary" />
                <b>{moneyShort(wallet.client.available)}</b>
              </Link>
            )}
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {initials(user.username)}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-0.5">
                  <p className="text-sm font-semibold">{user.username}</p>
                  <p className="text-xs font-normal text-muted-foreground">
                    {user.client_profile?.business_name || user.email || user.phone}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-28 md:pb-10">{children}</main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}