"use client";

import { Bell } from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import Link from "next/link";

export function NotificationBell() {
  const { notifications, unread, refresh } = useNotifications();

  async function markAllRead() {
    await api.post("/api/notifications/mark-all-read/");
    refresh();
  }

  return (
    <DropdownMenu>
      {/* 
        Use standard button styling on the Trigger directly instead of wrapping a <Button>.
        The shadcn DropdownMenuTrigger internally renders a <button>, so wrapping another 
        <Button> causes the "button cannot be descendant of button" hydration error.
      */}
      <DropdownMenuTrigger className="relative inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs underline hover:text-foreground text-muted-foreground">
              Mark all read
            </button>
          )}
        </div>
        
        <div className="max-h-80 overflow-auto">
          {notifications.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">No notifications</p>
          ) : (
            notifications.slice(0, 15).map((n) => (
              <DropdownMenuItem key={n.id} asChild>
                <Link href={n.link || "#"} className="flex flex-col items-start gap-0.5 cursor-pointer">
                  <p className={`text-sm ${!n.read ? "font-semibold" : ""}`}>{n.title}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                  <p className="text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</p>
                </Link>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}