import type { AppDataBundle, NotificationPreferences, SessionState, UserAccount } from "../types/plant";
import { createDemoDataset } from "../data/library";
import { hashPassword } from "./plantLogic";

const KEYS = {
  accounts: "plantcare_accounts_v1",
  session: "plantcare_session_v1",
  onboardingDone: "plantcare_onboarding_done_v1",
  dataPrefix: "plantcare_data_v1_",
  browserNotifs: "plantcare_browser_notifs_v1",
  notifPrefs: "plantcare_notif_prefs_v1",
} as const;

export const DEFAULT_NOTIF_PREFS: NotificationPreferences = {
  watering: true,
  fertilization: true,
  disease: true,
  maintenance: true,
};

export const DEMO_CREDENTIALS = {
  email: "maya@plantcare.demo",
  password: "password123",
  fullName: "Maya Patel",
  mobile: "5550192834",
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadAccounts(): UserAccount[] {
  return safeParse<UserAccount[]>(localStorage.getItem(KEYS.accounts), []);
}

export function saveAccounts(accounts: UserAccount[]): void {
  localStorage.setItem(KEYS.accounts, JSON.stringify(accounts));
}

export async function ensureDemoAccount(): Promise<UserAccount> {
  const accounts = loadAccounts();
  const existing = accounts.find(
    (a) => a.email.toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase(),
  );
  if (existing) return existing;

  const passwordHash = await hashPassword(DEMO_CREDENTIALS.password);
  const demoUser: UserAccount = {
    id: "user-demo-maya",
    fullName: DEMO_CREDENTIALS.fullName,
    email: DEMO_CREDENTIALS.email,
    mobile: DEMO_CREDENTIALS.mobile,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  saveAccounts([...accounts, demoUser]);
  saveUserData(demoUser.id, createDemoDataset());
  return demoUser;
}

export function loadSession(): SessionState | null {
  const persistent = safeParse<SessionState | null>(localStorage.getItem(KEYS.session), null);
  if (persistent) return persistent;
  return safeParse<SessionState | null>(sessionStorage.getItem(KEYS.session), null);
}

export function saveSession(session: SessionState): void {
  if (session.remember) {
    localStorage.setItem(KEYS.session, JSON.stringify(session));
    sessionStorage.removeItem(KEYS.session);
  } else {
    sessionStorage.setItem(KEYS.session, JSON.stringify(session));
    localStorage.removeItem(KEYS.session);
  }
}

export function clearSession(): void {
  localStorage.removeItem(KEYS.session);
  sessionStorage.removeItem(KEYS.session);
}

export function isOnboardingDone(): boolean {
  return localStorage.getItem(KEYS.onboardingDone) === "1";
}

export function markOnboardingDone(): void {
  localStorage.setItem(KEYS.onboardingDone, "1");
}

export function loadUserData(userId: string): AppDataBundle {
  const raw = localStorage.getItem(`${KEYS.dataPrefix}${userId}`);
  const parsed = safeParse<AppDataBundle | null>(raw, null);
  if (parsed && Array.isArray(parsed.plants)) {
    return parsed;
  }
  const initial: AppDataBundle = {
    plants: [],
    wateringSchedules: [],
    wateringLogs: [],
    fertilizerSchedules: [],
    fertilizerLogs: [],
    diseaseHistory: [],
    notifications: [],
    activities: [],
  };
  saveUserData(userId, initial);
  return initial;
}

export function saveUserData(userId: string, bundle: AppDataBundle): void {
  localStorage.setItem(`${KEYS.dataPrefix}${userId}`, JSON.stringify(bundle));
}

export function getBrowserNotifsEnabled(): boolean {
  return localStorage.getItem(KEYS.browserNotifs) === "1";
}

export function setBrowserNotifsEnabled(enabled: boolean): void {
  localStorage.setItem(KEYS.browserNotifs, enabled ? "1" : "0");
}

export function loadNotificationPreferences(): NotificationPreferences {
  const saved = safeParse<Partial<NotificationPreferences> | null>(
    localStorage.getItem(KEYS.notifPrefs),
    null,
  );
  return {
    watering: saved?.watering ?? DEFAULT_NOTIF_PREFS.watering,
    fertilization: saved?.fertilization ?? DEFAULT_NOTIF_PREFS.fertilization,
    disease: saved?.disease ?? DEFAULT_NOTIF_PREFS.disease,
    maintenance: saved?.maintenance ?? DEFAULT_NOTIF_PREFS.maintenance,
  };
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  localStorage.setItem(KEYS.notifPrefs, JSON.stringify(prefs));
}

export async function requestLocalNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function sendLocalNotification(title: string, body: string): void {
  if (
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted" &&
    getBrowserNotifsEnabled()
  ) {
    try {
      new Notification(title, { body });
    } catch {
      // Safe no-op in restricted iframe contexts
    }
  }
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
