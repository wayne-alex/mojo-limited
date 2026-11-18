"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { useAuth } from "@/providers/auth-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Backend links may point at the other role's area (e.g. /client/jobs/1). Re-root them for the current user. */
function roleLink(link: string | undefined, role: string | undefined) {
  if (!link) return "#";
  if (!role || role === "admin") return link;
  if (link.startsWith("/client/") || link.startsWith("/worker/")) {
    return `/${role}/${link.split("/").slice(2).join("/")}`;
  }
  if (link.startsWith("/jobs/")) return `/${role}${link}`;
  return link;
}

export function NotificationBell() {
  const { user } = useAuth();
  const { notifications, unread, refresh } = useNotifications();

  async function markAllRead() {
    await api.post("/api/notifications/mark-all-read/");
    refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Notifications"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground outline-none transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs font-medium text-primary hover:underline">
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-96 overflow-auto">
          {notifications.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">You&apos;re all caught up</p>
          ) : (
            notifications.slice(0, 15).map((n) => (
              <DropdownMenuItem
                key={n.id}
                render={<Link href={roleLink(n.link, user?.role)} />}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-none border-b px-4 py-3 last:border-0",
                  !n.read && "bg-primary/5",
                )}
              >
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                <span className="min-w-0">
                  <span className={cn("block text-sm", !n.read && "font-semibold")}>{n.title}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</span>
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}