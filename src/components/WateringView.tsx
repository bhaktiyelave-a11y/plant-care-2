import { useState, type FormEvent } from "react";
import { Bell, CheckCircle2, Droplets, Plus, Trash2, X } from "lucide-react";
import type { Plant, WateringLog, WateringSchedule, WateringTaskStatus } from "../types/plant";
import {
  addDaysToDateString,
  formatReadableDate,
  getTodayDateString,
  getWateringStatus,
} from "../utils/plantLogic";
import { PlantPhoto } from "./BotanicalVisuals";

interface WateringViewProps {
  plants: Plant[];
  schedules: WateringSchedule[];
  logs: WateringLog[];
  browserNotifsEnabled: boolean;
  onToggleBrowserNotifs: () => void;
  onAddSchedule: (schedule: Omit<WateringSchedule, "id">) => void;
  onCompleteSchedule: (scheduleId: string) => void;
  onDeleteSchedule: (scheduleId: string) => void;
}

export function WateringView({
  plants,
  schedules,
  logs,
  browserNotifsEnabled,
  onToggleBrowserNotifs,
  onAddSchedule,
  onCompleteSchedule,
  onDeleteSchedule,
}: WateringViewProps) {
  const [tab, setTab] = useState<"tasks" | "history">("tasks");
  const [statusFilter, setStatusFilter] = useState<"All" | WateringTaskStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [plantId, setPlantId] = useState(plants[0]?.id || "");
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [frequencyDays, setFrequencyDays] = useState(5);
  const [reminderTime, setReminderTime] = useState("08:00");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const enriched = schedules
    .map((s) => ({
      schedule: s,
      plant: plants.find((p) => p.id === s.plantId),
      status: getWateringStatus(s),
    }))
    .filter((item) => item.plant)
    .sort((a, b) => a.schedule.nextWateringDate.localeCompare(b.schedule.nextWateringDate));

  const filtered =
    statusFilter === "All" ? enriched : enriched.filter((item) => item.status === statusFilter);

  const handleOpenAdd = () => {
    setPlantId(plants[0]?.id || "");
    setStartDate(getTodayDateString());
    setFrequencyDays(plants[0]?.wateringFrequencyDays || 5);
    setReminderTime("08:00");
    setNotes("");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!plantId) {
      setFormError("Please select a plant first.");
      return;
    }
    const freq = Number(frequencyDays);
    if (!Number.isFinite(freq) || freq < 1 || freq > 90) {
      setFormError("Watering frequency must be between 1 and 90 days.");
      return;
    }
    onAddSchedule({
      plantId,
      startDate,
      nextWateringDate: startDate >= getTodayDateString() ? startDate : addDaysToDateString(startDate, freq),
      frequencyDays: freq,
      reminderTime,
      notes: notes.trim(),
    });
    setModalOpen(false);
  };

  const statusTone = (status: WateringTaskStatus) => {
    if (status === "Overdue") return "text-[#C24E70] font-semibold";
    if (status === "Due Today") return "text-[#A87A14] font-semibold";
    if (status === "Completed") return "text-[#1B4D3E] font-semibold";
    return "text-[#4D6657] font-medium";
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">Watering Schedule</h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            Stay on top of today&apos;s watering tasks and view completed watering logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleBrowserNotifs}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
              browserNotifsEnabled
                ? "bg-[#EAF2EC] border-[#9ACBA8] text-[#1B4D3E]"
                : "bg-white border-[#DCE7DF] text-[#4D6657] hover:bg-[#F4F8F4]"
            }`}
          >
            <Bell className="w-4 h-4" />
            {browserNotifsEnabled ? "Alerts On" : "Enable Alerts"}
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            disabled={plants.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] disabled:opacity-50 cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Add Reminder
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAF2EC]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "tasks"}
            onClick={() => setTab("tasks")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
              tab === "tasks" ? "bg-white text-[#14261C] shadow-xs" : "text-[#4D6657] hover:text-[#14261C]"
            }`}
          >
            Schedules ({enriched.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            onClick={() => setTab("history")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
              tab === "history" ? "bg-white text-[#14261C] shadow-xs" : "text-[#4D6657] hover:text-[#14261C]"
            }`}
          >
            History ({logs.length})
          </button>
        </div>

        {tab === "tasks" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", "Overdue", "Due Today", "Upcoming", "Completed"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors min-h-[36px] ${
                  statusFilter === s
                    ? "bg-[#1B4D3E] text-white"
                    : "bg-white border border-[#DCE7DF] text-[#4D6657] hover:text-[#14261C]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "tasks" ? (
        filtered.length === 0 ? (
          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-10 text-center">
            <Droplets className="w-7 h-7 text-[#4A9D68] mx-auto mb-2" />
            <p className="text-base font-medium text-[#14261C]">No watering reminders here</p>
            <p className="mt-1 text-sm text-[#4D6657]">
              Adjust the status filter or create a new watering schedule.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden divide-y divide-[#EAF2EC]">
            {filtered.map(({ schedule, plant, status }) =>
              plant ? (
                <div
                  key={schedule.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F9FCF9] transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-[#EAF2EC]">
                      <PlantPhoto src={plant.photoUrl} alt={plant.name} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#4D6657]">
                        <span className={statusTone(status)}>{status}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">Next: {formatReadableDate(schedule.nextWateringDate)}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{schedule.reminderTime}</span>
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-semibold text-[#14261C] truncate">
                        {plant.name}
                      </h2>
                      <p className="text-xs text-[#4D6657] mt-0.5">
                        Every {schedule.frequencyDays} days
                        {schedule.notes ? ` · ${schedule.notes}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCompleteSchedule(schedule.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-xs font-medium hover:bg-[#143B2F] cursor-pointer min-h-[40px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Watered
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSchedule(schedule.id)}
                      aria-label={`Remove watering reminder for ${plant.name}`}
                      className="p-2.5 rounded-xl border border-[#DCE7DF] text-[#4D6657] hover:text-[#C24E70] hover:bg-[#FDF3F6] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : null,
            )}
          </div>
        )
      ) : logs.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-10 text-center">
          <p className="text-base font-medium text-[#14261C]">No watering history yet</p>
          <p className="mt-1 text-sm text-[#4D6657]">
            Mark a watering task as completed to build your plant care log.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden divide-y divide-[#EAF2EC]">
          {[...logs]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((log) => {
              const plant = plants.find((p) => p.id === log.plantId);
              return (
                <div key={log.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#14261C]">
                      {plant?.name || "Removed Plant"}
                    </p>
                    <p className="text-xs text-[#4D6657] mt-0.5">{log.notes || "Watering completed"}</p>
                  </div>
                  <p className="text-xs text-[#4D6657] tabular-nums shrink-0">
                    {formatReadableDate(log.date)} · {log.time}
                  </p>
                </div>
              );
            })}
        </div>
      )}

      {/* Add Watering Schedule Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label="Add watering reminder">
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">Add Watering Reminder</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="ws-plant" className="block text-sm font-medium text-[#14261C] mb-1">
                  Select Plant
                </label>
                <select
                  id="ws-plant"
                  value={plantId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPlantId(id);
                    const p = plants.find((x) => x.id === id);
                    if (p) setFrequencyDays(p.wateringFrequencyDays);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ws-date" className="block text-sm font-medium text-[#14261C] mb-1">
                    Watering Date
                  </label>
                  <input
                    id="ws-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ws-time" className="block text-sm font-medium text-[#14261C] mb-1">
                    Reminder Time
                  </label>
                  <input
                    id="ws-time"
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ws-freq" className="block text-sm font-medium text-[#14261C] mb-1">
                  Frequency (days)
                </label>
                <input
                  id="ws-freq"
                  type="number"
                  min={1}
                  max={90}
                  value={frequencyDays}
                  onChange={(e) => setFrequencyDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ws-notes" className="block text-sm font-medium text-[#14261C] mb-1">
                  Notes (optional)
                </label>
                <textarea
                  id="ws-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Use room-temperature filtered water"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                />
              </div>
              {formError && <p className="text-xs text-[#C24E70] font-medium">{formError}</p>}
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
