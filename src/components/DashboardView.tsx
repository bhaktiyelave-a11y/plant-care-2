import {
  Bell,
  BookOpen,
  Code2,
  Droplets,
  Leaf,
  Plus,
  ScanSearch,
  Sprout,
  ChevronRight,
} from "lucide-react";
import type {
  ActivityItem,
  AppScreen,
  FertilizerSchedule,
  Plant,
  UserAccount,
  WateringSchedule,
} from "../types/plant";
import {
  computeDashboardStats,
  formatRelativeTime,
  getWateringStatus,
} from "../utils/plantLogic";
import { PlantPhoto } from "./BotanicalVisuals";

interface DashboardViewProps {
  user: UserAccount;
  plants: Plant[];
  wateringSchedules: WateringSchedule[];
  fertilizerSchedules: FertilizerSchedule[];
  activities: ActivityItem[];
  unreadCount: number;
  onNavigate: (screen: AppScreen, plantId?: string) => void;
  onQuickWater: (scheduleId: string) => void;
}

export function DashboardView({
  user,
  plants,
  wateringSchedules,
  fertilizerSchedules,
  activities,
  unreadCount,
  onNavigate,
  onQuickWater,
}: DashboardViewProps) {
  const stats = computeDashboardStats(plants, wateringSchedules, fertilizerSchedules);
  const firstName = user.fullName.split(" ")[0] || "Gardener";

  const healthyPct = stats.totalPlants > 0 ? Math.round((stats.healthyPlants / stats.totalPlants) * 100) : 0;
  const attentionPct = stats.totalPlants > 0 ? Math.round((stats.needsAttentionPlants / stats.totalPlants) * 100) : 0;
  const diseasedPct = stats.totalPlants > 0 ? Math.max(0, 100 - healthyPct - attentionPct) : 0;

  // SVG Donut ring geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const healthyLen = (healthyPct / 100) * circumference;
  const attentionLen = (attentionPct / 100) * circumference;
  const diseasedLen = (diseasedPct / 100) * circumference;

  const dueTasks = wateringSchedules
    .map((ws) => ({
      schedule: ws,
      status: getWateringStatus(ws),
      plant: plants.find((p) => p.id === ws.plantId),
    }))
    .filter((item) => item.plant && (item.status === "Overdue" || item.status === "Due Today"))
    .slice(0, 4);

  const quickActions: { label: string; screen: AppScreen; icon: typeof Leaf; tone: string }[] = [
    { label: "My Plants", screen: "plants", icon: Leaf, tone: "bg-[#EAF2EC] text-[#1B4D3E]" },
    { label: "Watering", screen: "watering", icon: Droplets, tone: "bg-[#E7F4F1] text-[#1D6857]" },
    { label: "Fertilization", screen: "fertilization", icon: Sprout, tone: "bg-[#FDF8E7] text-[#A87A14]" },
    { label: "Disease Scan", screen: "disease", icon: ScanSearch, tone: "bg-[#FDF3F6] text-[#C24E70]" },
    { label: "Plant Library", screen: "library", icon: BookOpen, tone: "bg-[#EEF4EC] text-[#2F6A44]" },
    { label: "Notifications", screen: "notifications", icon: Bell, tone: "bg-[#F5F2F8] text-[#5B4D7A]" },
    { label: "Code Export", screen: "code-export", icon: Code2, tone: "bg-[#EDF2EE] text-[#1B4D3E]" },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Welcome header banner */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#4D6657]">
            Grow Healthy Plants, Naturally.
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#14261C] tracking-tight">
            Good day, {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("disease")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-[#1B4D3E] text-sm font-medium hover:bg-[#EAF2EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <ScanSearch className="w-4 h-4 text-[#C24E70]" />
            Scan Leaf
          </button>
          <button
            type="button"
            onClick={() => onNavigate("plants")}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Add Plant
          </button>
        </div>
      </section>

      {/* 4 Summary Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Garden summary">
        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#4D6657]">Total Plants</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#14261C] tabular-nums">
            {stats.totalPlants}
          </p>
          <p className="mt-1 text-xs text-[#4D6657]">Active collection</p>
        </div>

        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#4D6657]">Healthy Plants</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#1B4D3E] tabular-nums">
            {stats.healthyPlants}
          </p>
          <p className="mt-1 text-xs text-[#4A9D68] font-medium">
            {healthyPct}% thriving
          </p>
        </div>

        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#4D6657]">Today&apos;s Watering</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#14261C] tabular-nums">
            {stats.todaysWatering}
          </p>
          <p className="mt-1 text-xs text-[#4D6657]">
            {stats.todaysWatering === 0 ? "All caught up" : "Due or overdue"}
          </p>
        </div>

        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5 flex flex-col justify-between">
          <p className="text-xs font-medium text-[#4D6657]">Fertilization</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#A87A14] tabular-nums">
            {stats.upcomingFertilization}
          </p>
          <p className="mt-1 text-xs text-[#4D6657]">Next 14 days</p>
        </div>
      </section>

      {/* Quick Access Navigation */}
      <section aria-label="Quick access">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold text-[#14261C]">Quick Access</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.screen}
                type="button"
                onClick={() => onNavigate(action.screen)}
                className="group relative flex flex-col items-start gap-3 p-3.5 rounded-2xl bg-white border border-[#DCE7DF] hover:border-[#9ACBA8] transition-colors text-left cursor-pointer min-h-[44px] min-w-0"
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.tone}`}>
                    <Icon className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  {action.screen === "notifications" && unreadCount > 0 && (
                    <span className="text-xs font-semibold tabular-nums text-[#C24E70]">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <span className="text-sm font-medium text-[#14261C] truncate w-full">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Plant Health Overview + Today's Watering */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Plant Health Overview */}
        <div className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14261C]">
              Plant Health Overview
            </h2>
            <p className="mt-1 text-sm text-[#4D6657]">
              Current snapshot across your recorded plants.
            </p>
          </div>

          <div className="my-6 flex items-center gap-6">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#EAF2EC"
                  strokeWidth="12"
                />
                {stats.totalPlants > 0 && (
                  <>
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#1B4D3E"
                      strokeWidth="12"
                      strokeDasharray={`${healthyLen} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="round"
                    />
                    {attentionPct > 0 && (
                      <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke="#E0AE2D"
                        strokeWidth="12"
                        strokeDasharray={`${attentionLen} ${circumference}`}
                        strokeDashoffset={-healthyLen}
                      />
                    )}
                    {diseasedPct > 0 && (
                      <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke="#D96B8A"
                        strokeWidth="12"
                        strokeDasharray={`${diseasedLen} ${circumference}`}
                        strokeDashoffset={-(healthyLen + attentionLen)}
                      />
                    )}
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-semibold text-[#14261C] tabular-nums">
                  {healthyPct}%
                </span>
                <span className="text-[11px] text-[#4D6657]">Healthy</span>
              </div>
            </div>

            <div className="flex-1 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#14261C] font-medium">Healthy</span>
                <span className="tabular-nums text-[#1B4D3E] font-semibold">
                  {stats.healthyPlants}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#EAF2EC] pt-2.5">
                <span className="text-[#14261C] font-medium">Needs Attention</span>
                <span className="tabular-nums text-[#A87A14] font-semibold">
                  {stats.needsAttentionPlants}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#EAF2EC] pt-2.5">
                <span className="text-[#14261C] font-medium">Diseased</span>
                <span className="tabular-nums text-[#C24E70] font-semibold">
                  {stats.diseasedPlants}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("disease")}
            className="w-full py-2.5 rounded-xl bg-[#FDF3F6] text-[#C24E70] text-sm font-medium hover:bg-[#FBE9EE] transition-colors cursor-pointer min-h-[44px]"
          >
            Run AI Leaf Disease Check
          </button>
        </div>

        {/* Today's Watering & Care Queue */}
        <div className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-3xl p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                Watering Queue
              </h2>
              <p className="mt-1 text-sm text-[#4D6657]">
                Plants waiting for moisture today or past schedule.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("watering")}
              className="text-sm font-medium text-[#1B4D3E] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              View all
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-5 flex-1">
            {dueTasks.length === 0 ? (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center py-8 px-4 rounded-2xl bg-[#F4F8F4]">
                <Droplets className="w-7 h-7 text-[#4A9D68] mb-2" />
                <p className="text-sm font-medium text-[#14261C]">All plants are freshly watered</p>
                <p className="mt-1 text-xs text-[#4D6657]">
                  Add a watering reminder or check upcoming tasks anytime.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EAF2EC]">
                {dueTasks.map(({ schedule, status, plant }) =>
                  plant ? (
                    <li key={schedule.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#EAF2EC]">
                          <PlantPhoto src={plant.photoUrl} alt={plant.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#14261C] truncate">{plant.name}</p>
                          <p className="text-xs text-[#4D6657] mt-0.5">
                            <span className={status === "Overdue" ? "text-[#C24E70] font-medium" : "text-[#A87A14] font-medium"}>
                              {status}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{schedule.reminderTime}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{plant.location}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickWater(schedule.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-xs font-semibold hover:bg-[#1B4D3E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                      >
                        Mark Watered
                      </button>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Featured Plants + Recent Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-[#14261C]">Your Plants</h2>
            <button
              type="button"
              onClick={() => onNavigate("plants")}
              className="text-sm font-medium text-[#1B4D3E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Manage all
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {plants.length === 0 ? (
            <div className="bg-white border border-[#DCE7DF] rounded-3xl p-8 text-center">
              <Leaf className="w-8 h-8 text-[#4A9D68] mx-auto mb-3" />
              <p className="text-base font-medium text-[#14261C]">Your garden is empty</p>
              <p className="mt-1 text-sm text-[#4D6657]">
                Add your first plant manually or pick one from the Plant Library.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("plants")}
                className="mt-4 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer"
              >
                Add First Plant
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {plants.slice(0, 6).map((plant) => (
                <button
                  key={plant.id}
                  type="button"
                  onClick={() => onNavigate("plants", plant.id)}
                  className="group bg-white border border-[#DCE7DF] rounded-2xl overflow-hidden text-left hover:border-[#9ACBA8] transition-colors cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAF2EC]">
                    <PlantPhoto
                      src={plant.photoUrl}
                      alt={plant.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-xs text-[#4D6657]">
                      <span>{plant.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          plant.healthStatus === "Healthy"
                            ? "text-[#1B4D3E] font-medium"
                            : plant.healthStatus === "Needs Attention"
                              ? "text-[#A87A14] font-medium"
                              : "text-[#C24E70] font-medium"
                        }
                      >
                        {plant.healthStatus}
                      </span>
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#14261C] leading-snug">
                      {plant.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#4D6657]">
                      {plant.location} · Every {plant.wateringFrequencyDays}d
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-4 bg-white border border-[#DCE7DF] rounded-3xl p-6">
          <h2 className="font-display text-xl font-semibold text-[#14261C]">Recent Activities</h2>
          <p className="mt-1 text-sm text-[#4D6657]">Latest updates across your collection.</p>
          {activities.length === 0 ? (
            <p className="mt-6 text-sm text-[#4D6657]">No activities recorded yet.</p>
          ) : (
            <ul className="mt-5 divide-y divide-[#EAF2EC]">
              {activities.slice(0, 6).map((act) => (
                <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-[#14261C]">{act.title}</p>
                  <p className="mt-0.5 text-xs text-[#4D6657]">{act.detail}</p>
                  <p className="mt-1 text-[11px] text-[#6B8275] tabular-nums">
                    {formatRelativeTime(act.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
