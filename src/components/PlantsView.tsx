import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Droplets,
  Edit3,
  Plus,
  ScanSearch,
  Search,
  Sprout,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  DiseaseScanResult,
  FertilizerLog,
  HealthStatus,
  Plant,
  PlantCategory,
  SunlightLevel,
  WateringLog,
} from "../types/plant";
import { PHOTO_PRESETS, PLANT_CATEGORIES } from "../data/library";
import {
  filterPlants,
  formatReadableDate,
  getTodayDateString,
  validatePlantInput,
  type ValidationErrors,
} from "../utils/plantLogic";
import { PlantPhoto } from "./BotanicalVisuals";

const SUNLIGHT_OPTIONS: SunlightLevel[] = [
  "Low Light",
  "Indirect Light",
  "Bright Indirect",
  "Partial Sun",
  "Full Sun",
];

interface PlantsViewProps {
  plants: Plant[];
  wateringLogs: WateringLog[];
  fertilizerLogs: FertilizerLog[];
  diseaseHistory: DiseaseScanResult[];
  initialSelectedPlantId?: string | null;
  onClearInitialSelection: () => void;
  onAddPlant: (plant: Omit<Plant, "id" | "createdAt">) => void;
  onUpdatePlant: (plant: Plant) => void;
  onDeletePlant: (plantId: string) => void;
  onQuickWaterPlant: (plantId: string) => void;
  onScanPlant: (plantId: string) => void;
}

export function PlantsView({
  plants,
  wateringLogs,
  fertilizerLogs,
  diseaseHistory,
  initialSelectedPlantId,
  onClearInitialSelection,
  onAddPlant,
  onUpdatePlant,
  onDeletePlant,
  onQuickWaterPlant,
  onScanPlant,
}: PlantsViewProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<PlantCategory | "All">("All");
  const [healthFilter, setHealthFilter] = useState<"All" | HealthStatus>("All");
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedPlantId || null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Plant | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>(PHOTO_PRESETS[0].url);
  const [category, setCategory] = useState<PlantCategory>("Indoor Plants");
  const [plantingDate, setPlantingDate] = useState(getTodayDateString());
  const [location, setLocation] = useState("");
  const [soilType, setSoilType] = useState("");
  const [sunlight, setSunlight] = useState<SunlightLevel>("Bright Indirect");
  const [wateringFrequencyDays, setWateringFrequencyDays] = useState(7);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>("Healthy");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    if (initialSelectedPlantId) {
      setSelectedId(initialSelectedPlantId);
      onClearInitialSelection();
    }
  }, [initialSelectedPlantId, onClearInitialSelection]);

  const openAddModal = () => {
    setEditingPlant(null);
    setName("");
    setScientificName("");
    setPhotoUrl(PHOTO_PRESETS[0].url);
    setCategory("Indoor Plants");
    setPlantingDate(getTodayDateString());
    setLocation("");
    setSoilType("Well-draining potting mix");
    setSunlight("Bright Indirect");
    setWateringFrequencyDays(7);
    setHealthStatus("Healthy");
    setNotes("");
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (plant: Plant) => {
    setEditingPlant(plant);
    setName(plant.name);
    setScientificName(plant.scientificName || "");
    setPhotoUrl(plant.photoUrl);
    setCategory(plant.category as PlantCategory);
    setPlantingDate(plant.plantingDate);
    setLocation(plant.location);
    setSoilType(plant.soilType);
    setSunlight(plant.sunlight);
    setWateringFrequencyDays(plant.wateringFrequencyDays);
    setHealthStatus(plant.healthStatus);
    setNotes(plant.notes || "");
    setErrors({});
    setFormOpen(true);
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photoUrl: "Choose an image smaller than 2.5 MB." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.photoUrl;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validatePlantInput({
      name,
      location,
      soilType,
      wateringFrequencyDays: Number(wateringFrequencyDays),
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    const payload = {
      name: name.trim(),
      scientificName: scientificName.trim() || undefined,
      photoUrl,
      category,
      plantingDate,
      location: location.trim(),
      soilType: soilType.trim(),
      sunlight,
      wateringFrequencyDays: Number(wateringFrequencyDays),
      healthStatus,
      notes: notes.trim() || undefined,
    };
    if (editingPlant) {
      onUpdatePlant({ ...editingPlant, ...payload });
    } else {
      onAddPlant(payload);
    }
    setFormOpen(false);
  };

  const selectedPlant = plants.find((p) => p.id === selectedId) || null;
  const filtered = filterPlants(plants, search, categoryFilter, healthFilter);

  if (selectedPlant) {
    const plantWaterLogs = wateringLogs
      .filter((l) => l.plantId === selectedPlant.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const plantFertLogs = fertilizerLogs
      .filter((l) => l.plantId === selectedPlant.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const plantScans = diseaseHistory.filter((s) => s.plantId === selectedPlant.id);

    return (
      <div className="space-y-6 animate-fade-up">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4D6657] hover:text-[#1B4D3E] cursor-pointer min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Plants
        </button>

        <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto lg:h-full bg-[#EAF2EC]">
            <PlantPhoto src={selectedPlant.photoUrl} alt={selectedPlant.name} />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#4D6657]">
                <span>{selectedPlant.category}</span>
                <span aria-hidden="true"> · </span>
                <span
                  className={
                    selectedPlant.healthStatus === "Healthy"
                      ? "text-[#1B4D3E] font-semibold"
                      : selectedPlant.healthStatus === "Needs Attention"
                        ? "text-[#A87A14] font-semibold"
                        : "text-[#C24E70] font-semibold"
                  }
                >
                  {selectedPlant.healthStatus}
                </span>
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#14261C]">
                {selectedPlant.name}
              </h1>
              {selectedPlant.scientificName && (
                <p className="mt-1 text-sm italic text-[#4D6657]">{selectedPlant.scientificName}</p>
              )}

              <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-[#EAF2EC] pt-5 text-sm">
                <div>
                  <dt className="text-xs text-[#4D6657]">Location</dt>
                  <dd className="mt-0.5 font-medium text-[#14261C]">{selectedPlant.location}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4D6657]">Sunlight</dt>
                  <dd className="mt-0.5 font-medium text-[#14261C]">{selectedPlant.sunlight}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4D6657]">Soil Type</dt>
                  <dd className="mt-0.5 font-medium text-[#14261C]">{selectedPlant.soilType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4D6657]">Watering Cycle</dt>
                  <dd className="mt-0.5 font-medium text-[#14261C] tabular-nums">
                    Every {selectedPlant.wateringFrequencyDays} days
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4D6657]">Planted On</dt>
                  <dd className="mt-0.5 font-medium text-[#14261C] tabular-nums">
                    {formatReadableDate(selectedPlant.plantingDate)}
                  </dd>
                </div>
              </dl>

              {selectedPlant.notes && (
                <p className="mt-5 text-sm text-[#355444] bg-[#F4F8F4] rounded-2xl p-4">
                  {selectedPlant.notes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onQuickWaterPlant(selectedPlant.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
              >
                <Droplets className="w-4 h-4" />
                Mark Watered
              </button>
              <button
                type="button"
                onClick={() => onScanPlant(selectedPlant.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF3F6] text-[#C24E70] text-sm font-medium hover:bg-[#FBE9EE] cursor-pointer min-h-[44px]"
              >
                <ScanSearch className="w-4 h-4" />
                Check Leaf Health
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedPlant)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-[#14261C] text-sm font-medium hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
              >
                <Edit3 className="w-4 h-4" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedPlant)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F2D0DA] bg-white text-[#C24E70] text-sm font-medium hover:bg-[#FDF3F6] cursor-pointer min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* History panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#14261C] flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#4A9D68]" />
              Watering History
            </h2>
            {plantWaterLogs.length === 0 ? (
              <p className="mt-4 text-sm text-[#4D6657]">No watering logs recorded for this plant yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#EAF2EC]">
                {plantWaterLogs.map((log) => (
                  <li key={log.id} className="py-3">
                    <p className="text-sm font-medium text-[#14261C] tabular-nums">
                      {formatReadableDate(log.date)} · {log.time}
                    </p>
                    {log.notes && <p className="text-xs text-[#4D6657] mt-0.5">{log.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#14261C] flex items-center gap-2">
              <Sprout className="w-5 h-5 text-[#A87A14]" />
              Fertilization History
            </h2>
            {plantFertLogs.length === 0 ? (
              <p className="mt-4 text-sm text-[#4D6657]">No fertilization logs recorded for this plant yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#EAF2EC]">
                {plantFertLogs.map((log) => (
                  <li key={log.id} className="py-3">
                    <p className="text-sm font-medium text-[#14261C]">
                      {log.fertilizerName} ({log.quantity})
                    </p>
                    <p className="text-xs text-[#4D6657] mt-0.5 tabular-nums">
                      {formatReadableDate(log.date)} · {log.fertilizerType}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {plantScans.length > 0 && (
          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#14261C]">Disease Check History</h2>
            <ul className="mt-4 divide-y divide-[#EAF2EC]">
              {plantScans.map((scan) => (
                <li key={scan.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#14261C]">{scan.diseaseName}</p>
                    <p className="text-xs text-[#4D6657]">
                      {scan.healthStatus} · {formatReadableDate(scan.scannedAt.slice(0, 10))}
                    </p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#1B4D3E]">
                    {scan.confidence}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Reuse modals below */}
        {formOpen && renderPlantModal()}
        {deleteTarget && renderDeleteModal()}
      </div>
    );
  }

  function renderPlantModal() {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label={editingPlant ? "Edit Plant" : "Add Plant"}>
        <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-[#EAF2EC] px-6 py-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#14261C]">
              {editingPlant ? "Edit Plant" : "Add New Plant"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close plant form"
              className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
            <div>
              <label className="block text-sm font-medium text-[#14261C] mb-2">Plant Photo</label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#EAF2EC] border border-[#DCE7DF] shrink-0">
                  <PlantPhoto src={photoUrl} alt="Selected plant preview" />
                </div>
                <div className="flex-1 min-w-[200px] space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {PHOTO_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setPhotoUrl(preset.url)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                          photoUrl === preset.url
                            ? "bg-[#1B4D3E] text-white border-[#1B4D3E]"
                            : "bg-[#F4F8F4] text-[#14261C] border-[#DCE7DF] hover:bg-[#EAF2EC]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload your own photo
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                  </label>
                  {errors.photoUrl && <p className="text-xs text-[#C24E70]">{errors.photoUrl}</p>}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="plant-name" className="block text-sm font-medium text-[#14261C] mb-1">
                  Plant Name
                </label>
                <input
                  id="plant-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Balcony Tulsi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {errors.name && <p className="mt-1 text-xs text-[#C24E70]">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="plant-sci" className="block text-sm font-medium text-[#14261C] mb-1">
                  Botanical Name (optional)
                </label>
                <input
                  id="plant-sci"
                  type="text"
                  value={scientificName}
                  onChange={(e) => setScientificName(e.target.value)}
                  placeholder="e.g., Ocimum tenuiflorum"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
              </div>

              <div>
                <label htmlFor="plant-cat" className="block text-sm font-medium text-[#14261C] mb-1">
                  Plant Category
                </label>
                <select
                  id="plant-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PlantCategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                >
                  {PLANT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="plant-date" className="block text-sm font-medium text-[#14261C] mb-1">
                  Planting Date
                </label>
                <input
                  id="plant-date"
                  type="date"
                  value={plantingDate}
                  onChange={(e) => setPlantingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
              </div>

              <div>
                <label htmlFor="plant-loc" className="block text-sm font-medium text-[#14261C] mb-1">
                  Plant Location
                </label>
                <input
                  id="plant-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Sunny Balcony"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {errors.location && <p className="mt-1 text-xs text-[#C24E70]">{errors.location}</p>}
              </div>

              <div>
                <label htmlFor="plant-soil" className="block text-sm font-medium text-[#14261C] mb-1">
                  Soil Type
                </label>
                <input
                  id="plant-soil"
                  type="text"
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  placeholder="e.g., Rich loam & perlite"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {errors.soilType && <p className="mt-1 text-xs text-[#C24E70]">{errors.soilType}</p>}
              </div>

              <div>
                <label htmlFor="plant-sun" className="block text-sm font-medium text-[#14261C] mb-1">
                  Sunlight Requirements
                </label>
                <select
                  id="plant-sun"
                  value={sunlight}
                  onChange={(e) => setSunlight(e.target.value as SunlightLevel)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                >
                  {SUNLIGHT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="plant-freq" className="block text-sm font-medium text-[#14261C] mb-1">
                  Watering Frequency (days)
                </label>
                <input
                  id="plant-freq"
                  type="number"
                  min={1}
                  max={90}
                  value={wateringFrequencyDays}
                  onChange={(e) => setWateringFrequencyDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {errors.wateringFrequencyDays && (
                  <p className="mt-1 text-xs text-[#C24E70]">{errors.wateringFrequencyDays}</p>
                )}
              </div>

              <div>
                <label htmlFor="plant-health" className="block text-sm font-medium text-[#14261C] mb-1">
                  Health Status
                </label>
                <select
                  id="plant-health"
                  value={healthStatus}
                  onChange={(e) => setHealthStatus(e.target.value as HealthStatus)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                >
                  <option value="Healthy">Healthy</option>
                  <option value="Needs Attention">Needs Attention</option>
                  <option value="Diseased">Diseased</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="plant-notes" className="block text-sm font-medium text-[#14261C] mb-1">
                Care Notes (optional)
              </label>
              <textarea
                id="plant-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any soil tips, pruning notes, or recent observations..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium text-[#14261C] hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
              >
                {editingPlant ? "Save Changes" : "Save Plant"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function renderDeleteModal() {
    if (!deleteTarget) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label="Delete plant confirmation">
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6 w-full max-w-md">
          <h2 className="font-display text-xl font-semibold text-[#14261C]">
            Delete {deleteTarget.name}?
          </h2>
          <p className="mt-2 text-sm text-[#4D6657]">
            This will remove the plant along with its linked watering and fertilization schedules from your collection.
          </p>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium text-[#14261C] hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onDeletePlant(deleteTarget.id);
                if (selectedId === deleteTarget.id) setSelectedId(null);
                setDeleteTarget(null);
              }}
              className="px-5 py-2.5 rounded-xl bg-[#C24E70] text-white text-sm font-medium hover:bg-[#A63D5C] cursor-pointer min-h-[44px]"
            >
              Delete Plant
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14261C]">My Plants</h1>
          <p className="mt-1 text-sm text-[#4D6657]">
            Manage every plant&apos;s location, soil, sunlight, and care schedule.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer whitespace-nowrap min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Add Plant
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category, or location..."
            aria-label="Search plants"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 min-h-[44px]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as PlantCategory | "All")}
          aria-label="Filter by category"
          className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm text-[#14261C] min-h-[44px]"
        >
          <option value="All">All Categories</option>
          {PLANT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={healthFilter}
          onChange={(e) => setHealthFilter(e.target.value as "All" | HealthStatus)}
          aria-label="Filter by health status"
          className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm text-[#14261C] min-h-[44px]"
        >
          <option value="All">All Health States</option>
          <option value="Healthy">Healthy</option>
          <option value="Needs Attention">Needs Attention</option>
          <option value="Diseased">Diseased</option>
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE7DF] rounded-3xl p-12 text-center">
          <p className="text-base font-medium text-[#14261C]">No matching plants found</p>
          <p className="mt-1 text-sm text-[#4D6657]">
            Try clearing your filters or add a new plant to your collection.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
          >
            Add Plant
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((plant) => (
            <article
              key={plant.id}
              className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden flex flex-col hover:border-[#9ACBA8] transition-colors"
            >
              <button
                type="button"
                onClick={() => setSelectedId(plant.id)}
                className="aspect-[4/3] w-full overflow-hidden bg-[#EAF2EC] text-left cursor-pointer"
                aria-label={`View details for ${plant.name}`}
              >
                <PlantPhoto
                  src={plant.photoUrl}
                  alt={plant.name}
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                />
              </button>
              <div className="p-5 flex-1 flex flex-col">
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
                <h2 className="mt-1 font-display text-xl font-semibold text-[#14261C]">
                  {plant.name}
                </h2>
                <p className="mt-1 text-xs text-[#4D6657]">
                  {plant.location} · {plant.sunlight} · Every {plant.wateringFrequencyDays}d
                </p>

                <div className="mt-4 pt-3.5 border-t border-[#EAF2EC] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(plant.id)}
                    className="text-sm font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                  >
                    View Details
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(plant)}
                      aria-label={`Edit ${plant.name}`}
                      className="p-2 rounded-lg text-[#4D6657] hover:bg-[#EAF2EC] hover:text-[#1B4D3E] cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(plant)}
                      aria-label={`Delete ${plant.name}`}
                      className="p-2 rounded-lg text-[#4D6657] hover:bg-[#FDF3F6] hover:text-[#C24E70] cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && renderPlantModal()}
      {deleteTarget && renderDeleteModal()}
    </div>
  );
}
