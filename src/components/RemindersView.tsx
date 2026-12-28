import { useState } from "react";
import { Bell, Droplets, Sprout } from "lucide-react";
import type {
  AppNotification,
  FertilizerLog,
  FertilizerSchedule,
  Plant,
  WateringLog,
  WateringSchedule,
} from "../types/plant";
import { WateringView } from "./WateringView";
import { FertilizationView } from "./FertilizationView";
import { NotificationsView } from "./NotificationsView";

type ReminderTab = "watering" | "fertilization" | "notifications";

interface RemindersViewProps {
  plants: Plant[];
  wateringSchedules: WateringSchedule[];
  wateringLogs: WateringLog[];
  fertilizerSchedules: FertilizerSchedule[];
  fertilizerLogs: FertilizerLog[];
  notifications: AppNotification[];
  browserNotifsEnabled: boolean;
  onToggleBrowserNotifs: () => void;
  onAddWateringSchedule: (schedule: Omit<WateringSchedule, "id">) => void;
  onCompleteWatering: (scheduleId: string) => void;
  onDeleteWateringSchedule: (id: string) => void;
  onAddFertilizer: (schedule: Omit<FertilizerSchedule, "id">) => void;
  onUpdateFertilizer: (schedule: FertilizerSchedule) => void;
  onDeleteFertilizer: (id: string) => void;
  onCompleteFertilizer: (scheduleId: string) => void;
  onMarkNotifRead: (id: string) => void;
  onMarkAllNotifsRead: () => void;
  onClearNotifications: () => void;
  initialTab?: ReminderTab;
}

export function RemindersView({
  plants,
  wateringSchedules,
  wateringLogs,
  fertilizerSchedules,
  fertilizerLogs,
  notifications,
  browserNotifsEnabled,
  onToggleBrowserNotifs,
  onAddWateringSchedule,
  onCompleteWatering,
  onDeleteWateringSchedule,
  onAddFertilizer,
  onUpdateFertilizer,
  onDeleteFertilizer,
  onCompleteFertilizer,
  onMarkNotifRead,
  onMarkAllNotifsRead,
  onClearNotifications,
  initialTab = "watering",
}: RemindersViewProps) {
  const [subTab, setSubTab] = useState<ReminderTab>(initialTab);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:inline-flex bg-white border border-[#DCE7DF] rounded-2xl p-1.5 gap-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab("watering")}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              subTab === "watering"
                ? "bg-[#1B4D3E] text-white"
                : "text-[#4D6657] hover:bg-[#EAF2EC]"
            }`}
          >
            <Droplets className="w-4 h-4 shrink-0" />
            Watering
          </button>
          <button
            type="button"
            onClick={() => setSubTab("fertilization")}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              subTab === "fertilization"
                ? "bg-[#1B4D3E] text-white"
                : "text-[#4D6657] hover:bg-[#EAF2EC]"
            }`}
          >
            <Sprout className="w-4 h-4 shrink-0" />
            Fertilize
          </button>
          <button
            type="button"
            onClick={() => setSubTab("notifications")}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
              subTab === "notifications"
                ? "bg-[#1B4D3E] text-white"
                : "text-[#4D6657] hover:bg-[#EAF2EC]"
            }`}
          >
            <Bell className="w-4 h-4 shrink-0" />
            Alerts
            {unreadCount > 0 && (
              <span
                className={`text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full ${
                  subTab === "notifications"
                    ? "bg-white/20 text-white"
                    : "bg-[#FDF3F6] text-[#C24E70]"
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === "watering" && (
        <WateringView
          plants={plants}
          schedules={wateringSchedules}
          logs={wateringLogs}
          browserNotifsEnabled={browserNotifsEnabled}
          onToggleBrowserNotifs={onToggleBrowserNotifs}
          onAddSchedule={onAddWateringSchedule}
          onCompleteSchedule={onCompleteWatering}
          onDeleteSchedule={onDeleteWateringSchedule}
        />
      )}

      {subTab === "fertilization" && (
        <FertilizationView
          plants={plants}
          schedules={fertilizerSchedules}
          logs={fertilizerLogs}
          onAddSchedule={onAddFertilizer}
          onUpdateSchedule={onUpdateFertilizer}
          onDeleteSchedule={onDeleteFertilizer}
          onCompleteSchedule={onCompleteFertilizer}
        />
      )}

      {subTab === "notifications" && (
        <NotificationsView
          notifications={notifications}
          onMarkRead={onMarkNotifRead}
          onMarkAllRead={onMarkAllNotifsRead}
          onClearAll={onClearNotifications}
        />
      )}
    </div>
  );
}
