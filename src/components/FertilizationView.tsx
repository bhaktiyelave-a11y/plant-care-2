import { useState, type FormEvent } from "react";
import { CheckCircle2, Edit3, Plus, Sprout, Trash2, X } from "lucide-react";
import type {
  FertilizerLog,
  FertilizerSchedule,
  FertilizerType,
  Plant,
} from "../types/plant";
import { daysBetweenDateStrings, formatReadableDate, getTodayDateString } from "../utils/plantLogic";
import { PlantPhoto } from "./BotanicalVisuals";

const FERT_TYPES: FertilizerType[] = ["Organic", "Liquid", "Slow-Release", "Granular", "Compost"];

interface FertilizationViewProps {
  plants: Plant[];
  schedules: FertilizerSchedule[];
  logs: FertilizerLog[];
  onAddSchedule: (schedule: Omit<FertilizerSchedule, "id">) => void;
  onUpdateSchedule: (schedule: FertilizerSchedule) => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onCompleteSchedule: (scheduleId: string) => void;
}

export function FertilizationView({
  plants,
  schedules,
  logs,
  onAddSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onCompleteSchedule,
}: FertilizationViewProps) {
  const [tab, setTab] = useState<"schedules" | "history">("schedules");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FertilizerSchedule | null>(null);

  const [plantId, setPlantId] = useState(plants[0]?.id || "");
  const [fertilizerName, setFertilizerName] = useState("");
  const [fertilizerType, setFertilizerType] = useState<FertilizerType>("Organic");
  const [nextDate, setNextDate] = useState(getTodayDateString());
  const [frequencyDays, setFrequencyDays] = useState(21);
  const [quantity, setQuantity] = useState("");
  const [instructions, setInstructions] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    setPlantId(plants[0]?.id || "");
    setFertilizerName("");
    setFertilizerType("Organic");
    setNextDate(getTodayDateString());
    setFrequencyDays(21);
    setQuantity("");
    setInstructions("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: FertilizerSchedule) => {
    setEditing(item);
    setPlantId(item.plantId);
    setFertilizerName(item.fertilizerName);
    setFertilizerType(item.fertilizerType);
    setNextDate(item.nextDate);
    setFrequencyDays(item.frequencyDays);
    setQuantity(item.quantity);
    setInstructions(item.instructions);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!plantId) {
      setFormError("Select a plant for this schedule.");
      return;
    }
    if (!fertilizerName.trim()) {
      setFormError("Enter a fertilizer name.");
      return;
    }
    if (!quantity.trim()) {
      setFormError("Enter the recommended quantity.");
      return;
    }
    const payload = {
      plantId,
      fertilizerName: fertilizerName.trim(),
      fertilizerType,
      nextDate,
      frequencyDays: Math.max(1, Number(frequencyDays) || 21),
      quantity: quantity.trim(),
      instructions: instructions.trim(),
    };
    if (editing) {
      onUpdateSchedule({ ...editing, ...payload });
    } else {
      onAddSchedule(payload);
    }
    setModalOpen(false);
  };

  const sorted = [...schedules].sort((a, b) => a.nextDate.localeCompare(b.nextDate));

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">Fertilization Plan</h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            Schedule organic feedings, dosage quantities, and instructions for thriving blooms.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={plants.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] disabled:opacity-50 cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Add Schedule
        </button>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAF2EC]" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "schedules"}
          onClick={() => setTab("schedules")}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
            tab === "schedules" ? "bg-white text-[#14261C] shadow-xs" : "text-[#4D6657] hover:text-[#14261C]"
          }`}
        >
          Upcoming ({sorted.length})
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

      {tab === "schedules" ? (
        sorted.length === 0 ? (
          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-10 text-center">
            <Sprout className="w-7 h-7 text-[#A87A14] mx-auto mb-2" />
            <p className="text-base font-medium text-[#14261C]">No fertilizer schedules yet</p>
            <p className="mt-1 text-sm text-[#4D6657]">
              Create a feeding plan to keep nutrients balanced across seasons.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {sorted.map((item) => {
              const plant = plants.find((p) => p.id === item.plantId);
              const daysLeft = daysBetweenDateStrings(getTodayDateString(), item.nextDate);
              const statusLabel =
                daysLeft < 0 ? "Overdue" : daysLeft === 0 ? "Due Today" : `In ${daysLeft}d`;
              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#DCE7DF] rounded-3xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#EAF2EC] shrink-0">
                      <PlantPhoto src={plant?.photoUrl} alt={plant?.name || "Plant"} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#4D6657]">
                        <span className={daysLeft <= 0 ? "text-[#A87A14] font-semibold" : "text-[#1B4D3E] font-medium"}>
                          {statusLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.fertilizerType}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatReadableDate(item.nextDate)}</span>
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-semibold text-[#14261C]">
                        {item.fertilizerName}
                      </h2>
                      <p className="text-xs text-[#4D6657] mt-0.5">
                        {plant?.name || "Plant"} · {item.quantity} · Every {item.frequencyDays} days
                      </p>
                      {item.instructions && (
                        <p className="mt-2 text-xs text-[#355444] bg-[#FDF8E7] rounded-xl px-3 py-2">
                          {item.instructions}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#EAF2EC]">
                    <button
                      type="button"
                      onClick={() => onCompleteSchedule(item.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-xs font-medium hover:bg-[#143B2F] cursor-pointer min-h-[40px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Applied
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.fertilizerName}`}
                        className="p-2 rounded-lg text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSchedule(item.id)}
                        aria-label={`Delete ${item.fertilizerName}`}
                        className="p-2 rounded-lg text-[#4D6657] hover:bg-[#FDF3F6] hover:text-[#C24E70] cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : logs.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-10 text-center">
          <p className="text-base font-medium text-[#14261C]">No fertilization history yet</p>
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
                      {log.fertilizerName} — {plant?.name || "Plant"}
                    </p>
                    <p className="text-xs text-[#4D6657] mt-0.5">
                      {log.fertilizerType} · {log.quantity}
                    </p>
                  </div>
                  <p className="text-xs text-[#4D6657] tabular-nums shrink-0">
                    {formatReadableDate(log.date)}
                  </p>
                </div>
              );
            })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label={editing ? "Edit fertilizer schedule" : "Add fertilizer schedule"}>
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                {editing ? "Edit Fertilizer Schedule" : "Add Fertilizer Schedule"}
              </h2>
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
                <label htmlFor="fs-plant" className="block text-sm font-medium text-[#14261C] mb-1">
                  Plant
                </label>
                <select
                  id="fs-plant"
                  value={plantId}
                  onChange={(e) => setPlantId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fs-name" className="block text-sm font-medium text-[#14261C] mb-1">
                    Fertilizer Name
                  </label>
                  <input
                    id="fs-name"
                    type="text"
                    value={fertilizerName}
                    onChange={(e) => setFertilizerName(e.target.value)}
                    placeholder="e.g., Organic Seaweed Feed"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fs-type" className="block text-sm font-medium text-[#14261C] mb-1">
                    Fertilizer Type
                  </label>
                  <select
                    id="fs-type"
                    value={fertilizerType}
                    onChange={(e) => setFertilizerType(e.target.value as FertilizerType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  >
                    {FERT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fs-date" className="block text-sm font-medium text-[#14261C] mb-1">
                    Fertilization Date
                  </label>
                  <input
                    id="fs-date"
                    type="date"
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="fs-freq" className="block text-sm font-medium text-[#14261C] mb-1">
                    Frequency (days)
                  </label>
                  <input
                    id="fs-freq"
                    type="number"
                    min={1}
                    max={180}
                    value={frequencyDays}
                    onChange={(e) => setFrequencyDays(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="fs-qty" className="block text-sm font-medium text-[#14261C] mb-1">
                  Quantity
                </label>
                <input
                  id="fs-qty"
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g., 5 ml per liter"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                />
              </div>
              <div>
                <label htmlFor="fs-inst" className="block text-sm font-medium text-[#14261C] mb-1">
                  Instructions
                </label>
                <textarea
                  id="fs-inst"
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Apply evenly around soil edge after watering..."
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
                  {editing ? "Save Changes" : "Save Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
