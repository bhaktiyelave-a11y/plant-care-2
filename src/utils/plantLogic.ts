import type {
  FertilizerSchedule,
  LibraryPlant,
  Plant,
  PlantCategory,
  WateringSchedule,
  WateringTaskStatus,
} from "../types/plant";

export function getTodayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return getTodayDateString();
  }
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + Math.max(1, Math.round(days)));
  return getTodayDateString(dt);
}

export function daysBetweenDateStrings(fromDate: string, toDate: string): number {
  const [fy, fm, fd] = fromDate.split("-").map(Number);
  const [ty, tm, td] = toDate.split("-").map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

export function getWateringStatus(
  schedule: WateringSchedule,
  todayStr = getTodayDateString(),
): WateringTaskStatus {
  if (schedule.lastCompletedDate === todayStr && schedule.nextWateringDate > todayStr) {
    return "Completed";
  }
  if (schedule.nextWateringDate < todayStr) {
    return "Overdue";
  }
  if (schedule.nextWateringDate === todayStr) {
    return "Due Today";
  }
  return "Upcoming";
}

export function computeDashboardStats(
  plants: Plant[],
  wateringSchedules: WateringSchedule[],
  fertilizerSchedules: FertilizerSchedule[],
  todayStr = getTodayDateString(),
) {
  const totalPlants = plants.length;
  const healthyPlants = plants.filter((p) => p.healthStatus === "Healthy").length;
  const needsAttentionPlants = plants.filter((p) => p.healthStatus === "Needs Attention").length;
  const diseasedPlants = plants.filter((p) => p.healthStatus === "Diseased").length;

  const todaysWatering = wateringSchedules.filter((ws) => {
    const status = getWateringStatus(ws, todayStr);
    return status === "Due Today" || status === "Overdue";
  }).length;

  const upcomingFertilization = fertilizerSchedules.filter((fs) => {
    const diff = daysBetweenDateStrings(todayStr, fs.nextDate);
    return diff >= 0 && diff <= 14;
  }).length;

  return {
    totalPlants,
    healthyPlants,
    needsAttentionPlants,
    diseasedPlants,
    todaysWatering,
    upcomingFertilization,
  };
}

export function filterPlants(
  plants: Plant[],
  query: string,
  category: PlantCategory | "All",
  health: "All" | "Healthy" | "Needs Attention" | "Diseased" = "All",
): Plant[] {
  const q = query.trim().toLowerCase();
  return plants.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    if (health !== "All" && p.healthStatus !== health) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      (p.scientificName && p.scientificName.toLowerCase().includes(q))
    );
  });
}

export function filterLibraryPlants(
  library: LibraryPlant[],
  query: string,
  category: PlantCategory | "All",
): LibraryPlant[] {
  const q = query.trim().toLowerCase();
  return library.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.scientificName.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });
}

export function formatReadableDate(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(diffMs / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateRegistration(input: {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = "Enter your full name (at least 2 characters).";
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  const digits = input.mobile.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    errors.mobile = "Enter a valid mobile number (7–15 digits).";
  }
  if (input.password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

export function validateLogin(email: string, password: string): ValidationErrors {
  const errors: ValidationErrors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) {
    errors.password = "Enter your password.";
  }
  return errors;
}

export function validatePlantInput(input: {
  name: string;
  location: string;
  soilType: string;
  wateringFrequencyDays: number;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.name.trim()) {
    errors.name = "Plant name is required.";
  }
  if (!input.location.trim()) {
    errors.location = "Plant location is required.";
  }
  if (!input.soilType.trim()) {
    errors.soilType = "Soil type is required.";
  }
  if (!Number.isFinite(input.wateringFrequencyDays) || input.wateringFrequencyDays < 1 || input.wateringFrequencyDays > 90) {
    errors.wateringFrequencyDays = "Frequency must be between 1 and 90 days.";
  }
  return errors;
}

export function getSuggestedMoisturePercent(plant: Plant): number {
  if (plant.category === "Succulents") return 25;
  if (plant.wateringFrequencyDays <= 3) return 55;
  if (plant.wateringFrequencyDays <= 7) return 42;
  return 32;
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(`plantcare-v1:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Minimal deterministic fallback for non-secure contexts
  let hash = 2166136261;
  const input = `plantcare-v1:${password}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
