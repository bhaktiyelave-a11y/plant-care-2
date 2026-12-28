import { useState } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import type { AppNotification, NotificationKind } from "../types/plant";
import { formatRelativeTime } from "../utils/plantLogic";

interface NotificationsViewProps {
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

export function NotificationsView({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<"all" | "unread" | NotificationKind>("all");

  const filtered = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.read;
    return n.kind === filter;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const kindLabel = (kind: NotificationKind) => {
    if (kind === "watering") return "Watering Reminder";
    if (kind === "fertilization") return "Fertilization Reminder";
    if (kind === "disease") return "Disease Detection Update";
    return "Plant Maintenance";
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">Notifications</h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            {unreadCount > 0
              ? `${unreadCount} unread reminder${unreadCount === 1 ? "" : "s"} in your care feed.`
              : "All reminders and updates are read."}
          </p>
        </div>
        {notifications.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DCE7DF] bg-white text-sm font-medium text-[#1B4D3E] hover:bg-[#EAF2EC] disabled:opacity-50 cursor-pointer min-h-[40px]"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#F2D0DA] bg-white text-sm font-medium text-[#C24E70] hover:bg-[#FDF3F6] cursor-pointer min-h-[40px]"
            >
              <Trash2 className="w-4 h-4" />
              Clear Notifications
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: "All" },
            { key: "unread", label: `Unread (${unreadCount})` },
            { key: "watering", label: "Watering" },
            { key: "fertilization", label: "Fertilization" },
            { key: "disease", label: "Disease Updates" },
            { key: "maintenance", label: "Maintenance" },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[38px] ${
              filter === item.key
                ? "bg-[#1B4D3E] text-white"
                : "bg-white border border-[#DCE7DF] text-[#4D6657] hover:text-[#14261C]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-12 text-center">
          <Bell className="w-8 h-8 text-[#4A9D68] mx-auto mb-3" />
          <p className="text-base font-medium text-[#14261C]">No notifications here</p>
          <p className="mt-1 text-sm text-[#4D6657]">
            Watering alerts, fertilization dates, and disease check updates appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden divide-y divide-[#EAF2EC]">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                n.read ? "bg-white" : "bg-[#F4FAF5]"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#4D6657]">
                  <span className={n.read ? "" : "text-[#1B4D3E] font-semibold"}>
                    {kindLabel(n.kind)}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{formatRelativeTime(n.timestamp)}</span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#C24E70] font-semibold">Unread</span>
                    </>
                  )}
                </p>
                <h2 className="mt-1 text-sm sm:text-base font-semibold text-[#14261C]">
                  {n.title}
                </h2>
                <p className="mt-1 text-sm text-[#4D6657]">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(n.id)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#DCE7DF] bg-white text-xs font-medium text-[#1B4D3E] hover:bg-[#EAF2EC] shrink-0 cursor-pointer min-h-[38px]"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
