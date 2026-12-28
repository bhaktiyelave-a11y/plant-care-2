import type {
  AdminDiseaseRecord,
  AdminFertilizerRecord,
  AdminOverviewStats,
  AdminPlantRecord,
  AdminUserRecord,
  AdminWateringRecord,
  AppDataBundle,
  Plant,
  UserAccount,
} from "../types/plant";

// Session tokens stay strictly in memory (never in localStorage/sessionStorage).
let userToken: string | null = null;
let adminToken: string | null = null;

export function setUserToken(token: string | null): void {
  userToken = token;
}

export function getUserToken(): string | null {
  return userToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload && typeof (payload as { error: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return payload as T;
}

// --- Public & User Auth ---
export async function fetchCategories(): Promise<string[]> {
  const res = await requestJson<{ categories: string[] }>("/api/categories");
  return res.categories;
}

export async function apiRegister(payload: {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
}): Promise<{ token: string; user: UserAccount; data: AppDataBundle }> {
  const res = await requestJson<{ token: string; user: UserAccount; data: AppDataBundle }>(
    "/api/auth/register",
    { method: "POST", body: JSON.stringify(payload) },
  );
  setUserToken(res.token);
  return res;
}

export async function apiLogin(
  email: string,
  password: string,
): Promise<{ token: string; user: UserAccount; data: AppDataBundle }> {
  const res = await requestJson<{ token: string; user: UserAccount; data: AppDataBundle }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  setUserToken(res.token);
  return res;
}

export async function apiDemoLogin(): Promise<{
  token: string;
  user: UserAccount;
  data: AppDataBundle;
}> {
  const res = await requestJson<{ token: string; user: UserAccount; data: AppDataBundle }>(
    "/api/auth/demo",
    { method: "POST" },
  );
  setUserToken(res.token);
  return res;
}

export async function apiForgotPassword(email: string, newPassword: string): Promise<void> {
  await requestJson("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email, newPassword }),
  });
}

export async function apiLogoutUser(): Promise<void> {
  const tok = userToken;
  setUserToken(null);
  if (tok) {
    try {
      await requestJson("/api/auth/logout", { method: "POST" }, tok);
    } catch {
      // Safe best-effort cleanup
    }
  }
}

export async function apiUpdateProfile(updates: {
  fullName: string;
  email: string;
  mobile: string;
  avatarUrl?: string;
}): Promise<UserAccount> {
  const res = await requestJson<{ user: UserAccount }>(
    "/api/me/profile",
    { method: "PUT", body: JSON.stringify(updates) },
    userToken,
  );
  return res.user;
}

export async function apiChangePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await requestJson(
    "/api/me/password",
    { method: "PUT", body: JSON.stringify({ currentPassword, newPassword }) },
    userToken,
  );
}

export async function apiSaveUserData(data: AppDataBundle): Promise<void> {
  if (!userToken) return;
  await requestJson("/api/me/data", { method: "PUT", body: JSON.stringify({ data }) }, userToken);
}

// --- Administrator API ---
export interface AdminStatus {
  configured: boolean;
  requiresSetup: boolean;
  source: "env" | "claimed" | "none";
  adminEmailHint: string | null;
}

export interface AdminIdentity {
  id: string;
  email: string;
  fullName: string;
  role: "admin";
}

export async function apiAdminStatus(): Promise<AdminStatus> {
  return requestJson<AdminStatus>("/api/admin/status");
}

export async function apiAdminBootstrap(payload: {
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<{ token: string; admin: AdminIdentity }> {
  const res = await requestJson<{ token: string; admin: AdminIdentity }>(
    "/api/admin/bootstrap",
    { method: "POST", body: JSON.stringify(payload) },
  );
  setAdminToken(res.token);
  return res;
}

export async function apiAdminLogin(
  email: string,
  password: string,
): Promise<{ token: string; admin: AdminIdentity }> {
  const res = await requestJson<{ token: string; admin: AdminIdentity }>(
    "/api/admin/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
  setAdminToken(res.token);
  return res;
}

export async function apiAdminLogout(): Promise<void> {
  const tok = adminToken;
  setAdminToken(null);
  if (tok) {
    try {
      await requestJson("/api/auth/logout", { method: "POST" }, tok);
    } catch {
      // Safe best-effort cleanup
    }
  }
}

export async function apiAdminOverview(): Promise<{
  stats: AdminOverviewStats;
  categories: string[];
}> {
  return requestJson("/api/admin/overview", {}, adminToken);
}

export async function apiAdminUsers(search = ""): Promise<AdminUserRecord[]> {
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  const res = await requestJson<{ users: AdminUserRecord[] }>(
    `/api/admin/users${qs}`,
    {},
    adminToken,
  );
  return res.users;
}

export async function apiAdminSetUserStatus(userId: string, isActive: boolean): Promise<void> {
  await requestJson(
    `/api/admin/users/${encodeURIComponent(userId)}/status`,
    { method: "PATCH", body: JSON.stringify({ isActive }) },
    adminToken,
  );
}

export async function apiAdminPlants(): Promise<{
  plants: AdminPlantRecord[];
  categories: string[];
}> {
  return requestJson("/api/admin/plants", {}, adminToken);
}

export async function apiAdminCreatePlant(
  payload: Omit<Plant, "id" | "createdAt"> & { ownerId: string },
): Promise<AdminPlantRecord> {
  const res = await requestJson<{ plant: AdminPlantRecord }>(
    "/api/admin/plants",
    { method: "POST", body: JSON.stringify(payload) },
    adminToken,
  );
  return res.plant;
}

export async function apiAdminUpdatePlant(
  ownerId: string,
  plantId: string,
  payload: Partial<Plant>,
): Promise<AdminPlantRecord> {
  const res = await requestJson<{ plant: AdminPlantRecord }>(
    `/api/admin/plants/${encodeURIComponent(ownerId)}/${encodeURIComponent(plantId)}`,
    { method: "PUT", body: JSON.stringify(payload) },
    adminToken,
  );
  return res.plant;
}

export async function apiAdminDeletePlant(ownerId: string, plantId: string): Promise<void> {
  await requestJson(
    `/api/admin/plants/${encodeURIComponent(ownerId)}/${encodeURIComponent(plantId)}`,
    { method: "DELETE" },
    adminToken,
  );
}

export async function apiAdminAddCategory(name: string): Promise<string[]> {
  const res = await requestJson<{ categories: string[] }>(
    "/api/admin/categories",
    { method: "POST", body: JSON.stringify({ name }) },
    adminToken,
  );
  return res.categories;
}

export async function apiAdminDeleteCategory(name: string): Promise<string[]> {
  const res = await requestJson<{ categories: string[] }>(
    `/api/admin/categories/${encodeURIComponent(name)}`,
    { method: "DELETE" },
    adminToken,
  );
  return res.categories;
}

export async function apiAdminDiseaseRecords(): Promise<AdminDiseaseRecord[]> {
  const res = await requestJson<{ records: AdminDiseaseRecord[] }>(
    "/api/admin/disease-records",
    {},
    adminToken,
  );
  return res.records;
}

export async function apiAdminDeleteDiseaseRecord(
  ownerId: string,
  scanId: string,
): Promise<void> {
  await requestJson(
    `/api/admin/disease-records/${encodeURIComponent(ownerId)}/${encodeURIComponent(scanId)}`,
    { method: "DELETE" },
    adminToken,
  );
}

export async function apiAdminSchedules(): Promise<{
  watering: AdminWateringRecord[];
  fertilization: AdminFertilizerRecord[];
}> {
  return requestJson("/api/admin/schedules", {}, adminToken);
}

export interface AdminReportData {
  type: string;
  headers: string[];
  rows: (string | number | boolean)[][];
  generatedAt: string;
}

export async function apiAdminReport(
  type: "users" | "plants" | "disease" | "activity",
): Promise<AdminReportData> {
  return requestJson(`/api/admin/reports/${type}`, {}, adminToken);
}

export async function apiAdminDownloadCsv(
  type: "users" | "plants" | "disease" | "activity",
): Promise<void> {
  const res = await fetch(`/api/admin/reports/${type}?format=csv`, {
    headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
  });
  if (!res.ok) {
    throw new ApiError("Failed to export CSV report.", res.status);
  }
  const csv = await res.text();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `plant-care-${type}-report.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
