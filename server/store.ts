import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "..", "data");
const STORE_PATH = path.resolve(DATA_DIR, "plantcare-store.json");

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error("Unsafe store path configuration.");
}

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  avatarUrl?: string;
  role: "user" | "admin";
  isActive: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredPlant {
  id: string;
  name: string;
  scientificName?: string;
  photoUrl: string;
  category: string;
  plantingDate: string;
  location: string;
  soilType: string;
  sunlight: "Low Light" | "Indirect Light" | "Bright Indirect" | "Partial Sun" | "Full Sun";
  wateringFrequencyDays: number;
  healthStatus: "Healthy" | "Needs Attention" | "Diseased";
  notes?: string;
  createdAt: string;
}

export interface StoredWateringSchedule {
  id: string;
  plantId: string;
  startDate: string;
  nextWateringDate: string;
  frequencyDays: number;
  reminderTime: string;
  notes: string;
  lastCompletedDate?: string;
}

export interface StoredWateringLog {
  id: string;
  plantId: string;
  scheduleId?: string;
  date: string;
  time: string;
  notes: string;
}

export interface StoredFertilizerSchedule {
  id: string;
  plantId: string;
  fertilizerName: string;
  fertilizerType: "Organic" | "Liquid" | "Slow-Release" | "Granular" | "Compost";
  nextDate: string;
  frequencyDays: number;
  quantity: string;
  instructions: string;
  lastCompletedDate?: string;
}

export interface StoredFertilizerLog {
  id: string;
  plantId: string;
  scheduleId?: string;
  fertilizerName: string;
  fertilizerType: "Organic" | "Liquid" | "Slow-Release" | "Granular" | "Compost";
  quantity: string;
  date: string;
  notes: string;
}

export interface StoredDiseaseScan {
  id: string;
  plantId?: string;
  imageUrl: string;
  scannedAt: string;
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

export interface StoredNotification {
  id: string;
  kind: "watering" | "fertilization" | "disease" | "maintenance";
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  relatedPlantId?: string;
}

export interface StoredActivity {
  id: string;
  kind: "watering" | "fertilization" | "disease" | "maintenance" | "plant";
  title: string;
  detail: string;
  timestamp: string;
}

export interface StoredDataBundle {
  plants: StoredPlant[];
  wateringSchedules: StoredWateringSchedule[];
  wateringLogs: StoredWateringLog[];
  fertilizerSchedules: StoredFertilizerSchedule[];
  fertilizerLogs: StoredFertilizerLog[];
  diseaseHistory: StoredDiseaseScan[];
  notifications: StoredNotification[];
  activities: StoredActivity[];
}

export interface StoredAdminCredential {
  email: string;
  passwordSalt: string;
  passwordHash: string;
  claimedAt: string;
}

export interface PlantCareStore {
  version: number;
  adminCredential: StoredAdminCredential | null;
  categories: string[];
  users: StoredUser[];
  userData: Record<string, StoredDataBundle>;
}

export interface AuthSession {
  token: string;
  userId: string;
  email: string;
  role: "user" | "admin";
  createdAt: number;
}

const DEFAULT_CATEGORIES = [
  "Indoor Plants",
  "Outdoor Plants",
  "Flowering Plants",
  "Medicinal Plants",
  "Vegetable Plants",
  "Succulents",
];

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const sessions = new Map<string, AuthSession>();

export function hashSecret(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { salt: actualSalt, hash: derived };
}

export function verifySecret(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function issueSession(userId: string, email: string, role: "user" | "admin"): AuthSession {
  const token = crypto.randomBytes(32).toString("hex");
  const session: AuthSession = {
    token,
    userId,
    email,
    role,
    createdAt: Date.now(),
  };
  sessions.set(token, session);
  return session;
}

export function getSessionByToken(token: string | null | undefined): AuthSession | null {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function revokeSession(token: string | null | undefined): void {
  if (token) sessions.delete(token);
}

export function revokeAllUserSessions(userId: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
    }
  }
}

export function emptyBundle(): StoredDataBundle {
  return {
    plants: [],
    wateringSchedules: [],
    wateringLogs: [],
    fertilizerSchedules: [],
    fertilizerLogs: [],
    diseaseHistory: [],
    notifications: [],
    activities: [],
  };
}

function dateOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function createInitialStore(): PlantCareStore {
  const nowIso = new Date().toISOString();
  const today = dateOffset(0);
  const yesterday = dateOffset(-1);
  const twoDaysAgo = dateOffset(-2);
  const threeDaysAhead = dateOffset(3);
  const fiveDaysAhead = dateOffset(5);
  const eightDaysAhead = dateOffset(8);
  const twelveDaysAhead = dateOffset(12);

  // Sample accounts use random non-guessable salts; Maya is accessible via Demo Garden endpoint
  const mayaPw = hashSecret(crypto.randomBytes(24).toString("hex"));
  const aaravPw = hashSecret(crypto.randomBytes(24).toString("hex"));
  const elenaPw = hashSecret(crypto.randomBytes(24).toString("hex"));

  const users: StoredUser[] = [
    {
      id: "user-demo-maya",
      fullName: "Maya Patel",
      email: "maya@plantcare.demo",
      mobile: "5550192834",
      role: "user",
      isActive: true,
      passwordSalt: mayaPw.salt,
      passwordHash: mayaPw.hash,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
    },
    {
      id: "user-sample-aarav",
      fullName: "Aarav Sharma",
      email: "aarav@plantcare.demo",
      mobile: "5550147821",
      role: "user",
      isActive: true,
      passwordSalt: aaravPw.salt,
      passwordHash: aaravPw.hash,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    },
    {
      id: "user-sample-elena",
      fullName: "Elena Rivera",
      email: "elena@plantcare.demo",
      mobile: "5550186432",
      role: "user",
      isActive: false,
      passwordSalt: elenaPw.salt,
      passwordHash: elenaPw.hash,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 27).toISOString(),
    },
  ];

  const userData: Record<string, StoredDataBundle> = {
    "user-demo-maya": {
      plants: [
        {
          id: "plant-monstera",
          name: "Living Room Monstera",
          scientificName: "Monstera deliciosa",
          photoUrl: "/src/assets/images/plant_monstera_1798167441603.jpg",
          category: "Indoor Plants",
          plantingDate: dateOffset(-120),
          location: "Living Room · East Window",
          soilType: "Chunky Peat-Free Mix",
          sunlight: "Bright Indirect",
          wateringFrequencyDays: 7,
          healthStatus: "Healthy",
          notes: "New fenestrated leaf unfurling cleanly on the north stem.",
          createdAt: nowIso,
        },
        {
          id: "plant-snake",
          name: "Study Snake Plant",
          scientificName: "Dracaena trifasciata",
          photoUrl: "/src/assets/images/plant_snake_1798167442440.jpg",
          category: "Succulents",
          plantingDate: dateOffset(-210),
          location: "Home Study · Bookshelf",
          soilType: "Cactus & Perlite Blend",
          sunlight: "Indirect Light",
          wateringFrequencyDays: 14,
          healthStatus: "Healthy",
          notes: "Very steady growth; avoid watering until soil feels bone dry.",
          createdAt: nowIso,
        },
        {
          id: "plant-peace-lily",
          name: "Hallway Peace Lily",
          scientificName: "Spathiphyllum wallisii",
          photoUrl: "/src/assets/images/plant_peace_lily_1798167443274.jpg",
          category: "Indoor Plants",
          plantingDate: dateOffset(-95),
          location: "Hallway Console",
          soilType: "Organic Coir Blend",
          sunlight: "Low Light",
          wateringFrequencyDays: 5,
          healthStatus: "Needs Attention",
          notes: "Slightly dry leaf tip noticed — keep soil evenly moist.",
          createdAt: nowIso,
        },
        {
          id: "plant-rose",
          name: "Balcony Blush Rose",
          scientificName: "Rosa × hybrida",
          photoUrl: "/src/assets/images/plant_rose_pink_1798167444807.jpg",
          category: "Flowering Plants",
          plantingDate: dateOffset(-75),
          location: "South Balcony",
          soilType: "Compost-Rich Loam",
          sunlight: "Full Sun",
          wateringFrequencyDays: 3,
          healthStatus: "Healthy",
          notes: "Four fresh pink buds opening this week.",
          createdAt: nowIso,
        },
        {
          id: "plant-tulsi",
          name: "Kitchen Tulsi & Basil",
          scientificName: "Ocimum tenuiflorum",
          photoUrl: "/src/assets/images/plant_basil_herb_1798167444138.jpg",
          category: "Medicinal Plants",
          plantingDate: dateOffset(-45),
          location: "Kitchen Windowsill",
          soilType: "Rich Herb Potting Soil",
          sunlight: "Full Sun",
          wateringFrequencyDays: 2,
          healthStatus: "Healthy",
          notes: "Pinch small flower spikes to keep leaves tender.",
          createdAt: nowIso,
        },
      ],
      wateringSchedules: [
        {
          id: "ws-monstera",
          plantId: "plant-monstera",
          startDate: dateOffset(-7),
          nextWateringDate: today,
          frequencyDays: 7,
          reminderTime: "08:00",
          notes: "Water until a few drops exit the drainage hole.",
          lastCompletedDate: dateOffset(-7),
        },
        {
          id: "ws-tulsi",
          plantId: "plant-tulsi",
          startDate: dateOffset(-2),
          nextWateringDate: today,
          frequencyDays: 2,
          reminderTime: "07:30",
          notes: "Gentle morning soak at the soil base.",
          lastCompletedDate: twoDaysAgo,
        },
        {
          id: "ws-peace-lily",
          plantId: "plant-peace-lily",
          startDate: dateOffset(-6),
          nextWateringDate: yesterday,
          frequencyDays: 5,
          reminderTime: "09:00",
          notes: "Use filtered room-temperature water.",
          lastCompletedDate: dateOffset(-6),
        },
        {
          id: "ws-rose",
          plantId: "plant-rose",
          startDate: today,
          nextWateringDate: threeDaysAhead,
          frequencyDays: 3,
          reminderTime: "07:00",
          notes: "Avoid splashing water directly on petals or leaves.",
          lastCompletedDate: today,
        },
        {
          id: "ws-snake",
          plantId: "plant-snake",
          startDate: dateOffset(-6),
          nextWateringDate: eightDaysAhead,
          frequencyDays: 14,
          reminderTime: "10:00",
          notes: "Check soil moisture deep before watering.",
          lastCompletedDate: dateOffset(-6),
        },
      ],
      wateringLogs: [
        {
          id: "wl-1",
          plantId: "plant-rose",
          scheduleId: "ws-rose",
          date: today,
          time: "07:12",
          notes: "Deep root watering completed; buds look crisp.",
        },
        {
          id: "wl-2",
          plantId: "plant-tulsi",
          scheduleId: "ws-tulsi",
          date: twoDaysAgo,
          time: "07:40",
          notes: "Light morning soak along soil edge.",
        },
        {
          id: "wl-3",
          plantId: "plant-monstera",
          scheduleId: "ws-monstera",
          date: dateOffset(-7),
          time: "08:15",
          notes: "Wiped leaves and rotated pot 90 degrees.",
        },
      ],
      fertilizerSchedules: [
        {
          id: "fs-monstera",
          plantId: "plant-monstera",
          fertilizerName: "Balanced Liquid Green Feed",
          fertilizerType: "Liquid",
          nextDate: threeDaysAhead,
          frequencyDays: 28,
          quantity: "5 ml per liter",
          instructions: "Mix into lukewarm water after regular watering.",
          lastCompletedDate: dateOffset(-25),
        },
        {
          id: "fs-rose",
          plantId: "plant-rose",
          fertilizerName: "Organic Rose Bloom Tonic",
          fertilizerType: "Organic",
          nextDate: fiveDaysAhead,
          frequencyDays: 21,
          quantity: "1 tbsp diluted",
          instructions: "Apply evenly around the drip line of the pot.",
          lastCompletedDate: dateOffset(-16),
        },
        {
          id: "fs-tulsi",
          plantId: "plant-tulsi",
          fertilizerName: "Seaweed Compost Tea",
          fertilizerType: "Compost",
          nextDate: twelveDaysAhead,
          frequencyDays: 21,
          quantity: "150 ml mild tea",
          instructions: "Apply early morning for gentle leaf vitality.",
          lastCompletedDate: dateOffset(-9),
        },
      ],
      fertilizerLogs: [
        {
          id: "fl-1",
          plantId: "plant-tulsi",
          scheduleId: "fs-tulsi",
          fertilizerName: "Seaweed Compost Tea",
          fertilizerType: "Compost",
          quantity: "150 ml mild tea",
          date: dateOffset(-9),
          notes: "Leaves stayed rich green all week.",
        },
        {
          id: "fl-2",
          plantId: "plant-rose",
          scheduleId: "fs-rose",
          fertilizerName: "Organic Rose Bloom Tonic",
          fertilizerType: "Organic",
          quantity: "1 tbsp diluted",
          date: dateOffset(-16),
          notes: "Promoted four new floral buds.",
        },
      ],
      diseaseHistory: [],
      notifications: [
        {
          id: "notif-1",
          kind: "watering",
          title: "Overdue: Hallway Peace Lily",
          message: "Scheduled watering was yesterday. Check topsoil moisture and water gently.",
          timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
          read: false,
          relatedPlantId: "plant-peace-lily",
        },
        {
          id: "notif-2",
          kind: "watering",
          title: "Due Today: Living Room Monstera",
          message: "Scheduled for 08:00. Water thoroughly until drainage runs clear.",
          timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
          read: false,
          relatedPlantId: "plant-monstera",
        },
        {
          id: "notif-3",
          kind: "fertilization",
          title: "Upcoming Feed: Living Room Monstera",
          message: "Balanced Liquid Green Feed is scheduled in 3 days (5 ml per liter).",
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
          read: true,
          relatedPlantId: "plant-monstera",
        },
      ],
      activities: [
        {
          id: "act-1",
          kind: "watering",
          title: "Watered Balcony Blush Rose",
          detail: "Deep root watering completed at 07:12",
          timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        },
        {
          id: "act-2",
          kind: "plant",
          title: "Added Kitchen Tulsi & Basil",
          detail: "Medicinal Plants · Full Sun · Every 2 days",
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
        },
        {
          id: "act-3",
          kind: "fertilization",
          title: "Fertilized Kitchen Tulsi & Basil",
          detail: "Applied 150 ml mild Seaweed Compost Tea",
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        },
      ],
    },
    "user-sample-aarav": {
      plants: [
        {
          id: "plant-aarav-tomato",
          name: "Terrace Cherry Tomato",
          scientificName: "Solanum lycopersicum",
          photoUrl: "",
          category: "Vegetable Plants",
          plantingDate: dateOffset(-60),
          location: "East Terrace",
          soilType: "Organic Vegetable Mix",
          sunlight: "Full Sun",
          wateringFrequencyDays: 2,
          healthStatus: "Healthy",
          notes: "First fruit cluster ripening nicely.",
          createdAt: nowIso,
        },
        {
          id: "plant-aarav-rose",
          name: "Porch Blush Rose",
          scientificName: "Rosa × hybrida",
          photoUrl: "/src/assets/images/plant_rose_pink_1798167444807.jpg",
          category: "Flowering Plants",
          plantingDate: dateOffset(-85),
          location: "Front Porch",
          soilType: "Loamy Garden Soil",
          sunlight: "Full Sun",
          wateringFrequencyDays: 3,
          healthStatus: "Needs Attention",
          notes: "Watch lower leaves after humid evenings.",
          createdAt: nowIso,
        },
      ],
      wateringSchedules: [
        {
          id: "ws-aarav-tomato",
          plantId: "plant-aarav-tomato",
          startDate: dateOffset(-2),
          nextWateringDate: today,
          frequencyDays: 2,
          reminderTime: "07:00",
          notes: "Deep soil-level watering.",
          lastCompletedDate: twoDaysAgo,
        },
      ],
      wateringLogs: [
        {
          id: "wl-aarav-1",
          plantId: "plant-aarav-tomato",
          scheduleId: "ws-aarav-tomato",
          date: twoDaysAgo,
          time: "07:10",
          notes: "Watered evenly at base.",
        },
      ],
      fertilizerSchedules: [
        {
          id: "fs-aarav-tomato",
          plantId: "plant-aarav-tomato",
          fertilizerName: "Organic Tomato Feed",
          fertilizerType: "Liquid",
          nextDate: dateOffset(4),
          frequencyDays: 14,
          quantity: "10 ml per liter",
          instructions: "Apply around root line after watering.",
        },
      ],
      fertilizerLogs: [],
      diseaseHistory: [],
      notifications: [],
      activities: [
        {
          id: "act-aarav-1",
          kind: "plant",
          title: "Added Terrace Cherry Tomato",
          detail: "Vegetable Plants · Full Sun · Every 2 days",
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
        },
      ],
    },
    "user-sample-elena": {
      plants: [
        {
          id: "plant-elena-snake",
          name: "Bedroom Snake Plant",
          scientificName: "Dracaena trifasciata",
          photoUrl: "/src/assets/images/plant_snake_1798167442440.jpg",
          category: "Succulents",
          plantingDate: dateOffset(-150),
          location: "Bedroom Corner",
          soilType: "Cactus Mix",
          sunlight: "Indirect Light",
          wateringFrequencyDays: 14,
          healthStatus: "Healthy",
          notes: "Low-maintenance air purifier.",
          createdAt: nowIso,
        },
      ],
      wateringSchedules: [
        {
          id: "ws-elena-snake",
          plantId: "plant-elena-snake",
          startDate: dateOffset(-5),
          nextWateringDate: dateOffset(9),
          frequencyDays: 14,
          reminderTime: "10:00",
          notes: "Keep dry between waterings.",
        },
      ],
      wateringLogs: [],
      fertilizerSchedules: [],
      fertilizerLogs: [],
      diseaseHistory: [],
      notifications: [],
      activities: [
        {
          id: "act-elena-1",
          kind: "plant",
          title: "Added Bedroom Snake Plant",
          detail: "Succulents · Indirect Light · Every 14 days",
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
        },
      ],
    },
  };

  return {
    version: 1,
    adminCredential: null,
    categories: [...DEFAULT_CATEGORIES],
    users,
    userData,
  };
}

let cachedStore: PlantCareStore | null = null;

export function loadStore(): PlantCareStore {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as Partial<PlantCareStore>;
      if (parsed && Array.isArray(parsed.users) && parsed.userData) {
        cachedStore = {
          version: 1,
          adminCredential: parsed.adminCredential ?? null,
          categories:
            Array.isArray(parsed.categories) && parsed.categories.length > 0
              ? parsed.categories
              : [...DEFAULT_CATEGORIES],
          users: parsed.users,
          userData: parsed.userData,
        };
        return cachedStore;
      }
    }
  } catch (err) {
    console.error("Failed to read store file, initializing fresh store:", err);
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

export function saveStore(store: PlantCareStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = path.resolve(DATA_DIR, `plantcare-store.${process.pid}.${Date.now()}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Unsafe temp store path.");
  }
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), "utf-8");
  fs.renameSync(tempPath, STORE_PATH);
  cachedStore = store;
}

export function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    avatarUrl: user.avatarUrl,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export function ensureUserBundle(store: PlantCareStore, userId: string): StoredDataBundle {
  if (!store.userData[userId]) {
    store.userData[userId] = emptyBundle();
  }
  return store.userData[userId];
}

export function getAdminEnvConfig(): { email: string; password: string | null } {
  const envEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const envPassword = (process.env.ADMIN_PASSWORD || "").trim();
  return {
    email: envEmail,
    password: envPassword.length > 0 ? envPassword : null,
  };
}

export function getAdminStatus(store: PlantCareStore) {
  const env = getAdminEnvConfig();
  if (env.password) {
    return {
      configured: true,
      requiresSetup: false,
      source: "env" as const,
      adminEmailHint: env.email || null,
    };
  }
  if (store.adminCredential) {
    return {
      configured: true,
      requiresSetup: false,
      source: "claimed" as const,
      adminEmailHint: store.adminCredential.email,
    };
  }
  return {
    configured: false,
    requiresSetup: true,
    source: "none" as const,
    adminEmailHint: env.email || null,
  };
}

export function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildAdminOverview(store: PlantCareStore) {
  const nonAdminUsers = store.users.filter((u) => u.role !== "admin");
  const activeUsers = nonAdminUsers.filter((u) => u.isActive).length;

  let totalPlants = 0;
  let totalScans = 0;
  let totalWateringSchedules = 0;
  let totalFertilizerSchedules = 0;

  const categoryMap = new Map<string, number>();
  for (const cat of store.categories) {
    categoryMap.set(cat, 0);
  }
  const healthMap = new Map<string, number>([
    ["Healthy", 0],
    ["Needs Attention", 0],
    ["Diseased", 0],
  ]);

  const recentActivities: {
    id: string;
    ownerName: string;
    kind: string;
    title: string;
    detail: string;
    timestamp: string;
  }[] = [];

  for (const user of nonAdminUsers) {
    const bundle = store.userData[user.id] || emptyBundle();
    totalPlants += bundle.plants.length;
    totalScans += bundle.diseaseHistory.length;
    totalWateringSchedules += bundle.wateringSchedules.length;
    totalFertilizerSchedules += bundle.fertilizerSchedules.length;

    for (const plant of bundle.plants) {
      categoryMap.set(plant.category, (categoryMap.get(plant.category) || 0) + 1);
      healthMap.set(plant.healthStatus, (healthMap.get(plant.healthStatus) || 0) + 1);
    }
    for (const act of bundle.activities.slice(0, 5)) {
      recentActivities.push({
        id: `${user.id}-${act.id}`,
        ownerName: user.fullName,
        kind: act.kind,
        title: act.title,
        detail: act.detail,
        timestamp: act.timestamp,
      });
    }
  }

  recentActivities.sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));

  return {
    totalUsers: nonAdminUsers.length,
    activeUsers,
    totalPlants,
    totalScans,
    totalWateringSchedules,
    totalFertilizerSchedules,
    categoryCounts: Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    healthCounts: Array.from(healthMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    recentActivities: recentActivities.slice(0, 12),
  };
}
