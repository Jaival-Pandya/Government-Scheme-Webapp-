"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { NotificationItem } from "./types";
import { Bell, Sparkles, FileCheck2, CheckCheck } from "lucide-react";

type Props = {
  notifications: NotificationItem[];
  unread: number;
  onMarkAll: () => void;
  onOpenScheme: (schemeId: string) => void;
};

export default function NotificationsPopover({ notifications, unread, onMarkAll, onOpenScheme }: Props) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative h-10 w-10" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="h-4 w-4" aria-hidden />
          {unread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={onMarkAll}>
              <CheckCheck className="h-3.5 w-3.5" aria-hidden /> Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet. Launch a new scheme from the dashboard to see live matching alerts.
            </p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => n.schemeId && onOpenScheme(n.schemeId)}
                className={`w-full text-left px-4 py-3 border-b last:border-0 transition-colors hover:bg-muted/60 ${!n.read ? "bg-emerald-50/50" : ""}`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      n.kind === "match" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {n.kind === "match" ? <Sparkles className="h-3.5 w-3.5" aria-hidden /> : <FileCheck2 className="h-3.5 w-3.5" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {new Date(n.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  {!n.read && <Badge className="shrink-0 bg-emerald-600 hover:bg-emerald-600 border-0">New</Badge>}
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
