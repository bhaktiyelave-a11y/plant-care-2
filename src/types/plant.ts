export type PlantCategory =
  | "Indoor Plants"
  | "Outdoor Plants"
  | "Flowering Plants"
  | "Medicinal Plants"
  | "Vegetable Plants"
  | "Succulents";

export type HealthStatus = "Healthy" | "Needs Attention" | "Diseased";

export type WateringTaskStatus = "Due Today" | "Upcoming" | "Completed" | "Overdue";

export type SunlightLevel =
  | "Low Light"
  | "Indirect Light"
  | "Bright Indirect"
  | "Partial Sun"
  | "Full Sun";

export type FertilizerType =
  | "Organic"
  | "Liquid"
  | "Slow-Release"
  | "Granular"
  | "Compost";

export type UserRole = "user" | "admin";

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  passwordHash?: string;
  avatarUrl?: string;
  role?: UserRole;
  isActive?: boolean;
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  avatarUrl?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  plantCount: number;
  scanCount: number;
  wateringScheduleCount: number;
  fertilizerScheduleCount: number;
}

export interface AdminPlantRecord extends Plant {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
}

export interface AdminDiseaseRecord extends DiseaseScanResult {
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
}

export interface AdminWateringRecord {
  schedule: WateringSchedule;
  plantName: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
}

export interface AdminFertilizerRecord {
  schedule: FertilizerSchedule;
  plantName: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  activeUsers: number;
  totalPlants: number;
  totalScans: number;
  totalWateringSchedules: number;
  totalFertilizerSchedules: number;
  categoryCounts: { category: string; count: number }[];
  healthCounts: { status: string; count: number }[];
  recentActivities: {
    id: string;
    ownerName: string;
    kind: string;
    title: string;
    detail: string;
    timestamp: string;
  }[];
}

export interface NotificationPreferences {
  watering: boolean;
  fertilization: boolean;
  disease: boolean;
  maintenance: boolean;
}

export interface SessionState {
  userId: string;
  remember: boolean;
  signedInAt: string;
}

export interface Plant {
  id: string;
  name: string;
  scientificName?: string;
  photoUrl: string;
  category: PlantCategory | string;
  plantingDate: string; // YYYY-MM-DD
  location: string;
  soilType: string;
  sunlight: SunlightLevel;
  wateringFrequencyDays: number;
  healthStatus: HealthStatus;
  notes?: string;
  createdAt: string;
}

export interface WateringSchedule {
  id: string;
  plantId: string;
  startDate: string; // YYYY-MM-DD
  nextWateringDate: string; // YYYY-MM-DD
  frequencyDays: number;
  reminderTime: string; // HH:mm
  notes: string;
  lastCompletedDate?: string;
}

export interface WateringLog {
  id: string;
  plantId: string;
  scheduleId?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  notes: string;
}

export interface FertilizerSchedule {
  id: string;
  plantId: string;
  fertilizerName: string;
  fertilizerType: FertilizerType;
  nextDate: string; // YYYY-MM-DD
  frequencyDays: number;
  quantity: string;
  instructions: string;
  lastCompletedDate?: string;
}

export interface FertilizerLog {
  id: string;
  plantId: string;
  scheduleId?: string;
  fertilizerName: string;
  fertilizerType: FertilizerType;
  quantity: string;
  date: string; // YYYY-MM-DD
  notes: string;
}

export interface DiseaseScanResult {
  id: string;
  plantId?: string;
  imageUrl: string;
  scannedAt: string; // ISO
  isPlantImage: boolean;
  imageQuality: "clear" | "unclear";
  plantName: string;
  diseaseName: string;
  healthStatus: "Healthy" | "Needs Attention" | "Diseased" | "Unclear";
  confidence: number;
  summary: string;
  symptoms: string[];
  possibleCauses: string[];
  recommendedTreatment: string[];
  preventionMethods: string[];
  careTip: string;
}

export interface LibraryPlant {
  id: string;
  name: string;
  scientificName: string;
  category: PlantCategory;
  photoUrl?: string;
  illustrationKey: "monstera" | "snake" | "lily" | "rose" | "basil" | "fern" | "aloe" | "tomato" | "lavender" | "jade" | "hibiscus" | "mint";
  description: string;
  waterRequirements: string;
  wateringFrequencyDays: number;
  sunlightRequirements: SunlightLevel;
  soilRequirements: string;
  fertilizerRequirements: string;
  commonDiseases: string[];
  careInstructions: string[];
}

export type NotificationKind = "watering" | "fertilization" | "disease" | "maintenance";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  timestamp: string; // ISO
  read: boolean;
  relatedPlantId?: string;
}

export interface ActivityItem {
  id: string;
  kind: NotificationKind | "plant";
  title: string;
  detail: string;
  timestamp: string; // ISO
}

export interface AppDataBundle {
  plants: Plant[];
  wateringSchedules: WateringSchedule[];
  wateringLogs: WateringLog[];
  fertilizerSchedules: FertilizerSchedule[];
  fertilizerLogs: FertilizerLog[];
  diseaseHistory: DiseaseScanResult[];
  notifications: AppNotification[];
  activities: ActivityItem[];
}

export type AppScreen =
  | "dashboard"
  | "plants"
  | "reminders"
  | "watering"
  | "fertilization"
  | "disease"
  | "library"
  | "notifications"
  | "code-export"
  | "profile";

export type CodeExportFormat =
  | "typescript"
  | "json"
  | "html"
  | "arduino"
  | "ics"
  | "expo-guide"
  | "backend-schema";
