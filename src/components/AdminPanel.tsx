import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Activity,
  BarChart3,
  CalendarClock,
  Camera,
  CheckCircle2,
  Download,
  Droplets,
  Edit3,
  Eye,
  LayoutDashboard,
  Leaf,
  LogOut,
  Plus,
  ScanSearch,
  Search,
  ShieldCheck,
  Sprout,
  Tag,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import type {
  AdminDiseaseRecord,
  AdminFertilizerRecord,
  AdminOverviewStats,
  AdminPlantRecord,
  AdminUserRecord,
  AdminWateringRecord,
  HealthStatus,
  SunlightLevel,
} from "../types/plant";
import { PHOTO_PRESETS } from "../data/library";
import { getWateringStatus } from "../utils/plantLogic";
import {
  apiAdminAddCategory,
  apiAdminCreatePlant,
  apiAdminDeleteCategory,
  apiAdminDeleteDiseaseRecord,
  apiAdminDeletePlant,
  apiAdminDiseaseRecords,
  apiAdminDownloadCsv,
  apiAdminLogout,
  apiAdminOverview,
  apiAdminPlants,
  apiAdminReport,
  apiAdminSchedules,
  apiAdminSetUserStatus,
  apiAdminUpdatePlant,
  apiAdminUsers,
  type AdminIdentity,
  type AdminReportData,
} from "../utils/api";
import { BrandLogo } from "./BrandLogo";
import { PlantPhoto } from "./BotanicalVisuals";

type AdminTab =
  | "overview"
  | "users"
  | "plants"
  | "disease"
  | "schedules"
  | "reports";

type ReportType = "users" | "plants" | "disease" | "activity";

interface AdminPanelProps {
  admin: AdminIdentity;
  onExit: () => void;
  onCategoriesUpdated: (categories: string[]) => void;
}

const SUNLIGHT_OPTIONS: SunlightLevel[] = [
  "Low Light",
  "Indirect Light",
  "Bright Indirect",
  "Partial Sun",
  "Full Sun",
];

const HEALTH_OPTIONS: HealthStatus[] = ["Healthy", "Needs Attention", "Diseased"];

function formatRelative(iso: string): string {
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return iso.slice(0, 10);
}

export function AdminPanel({ admin, onExit, onCategoriesUpdated }: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [plants, setPlants] = useState<AdminPlantRecord[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [diseaseRecords, setDiseaseRecords] = useState<AdminDiseaseRecord[]>([]);
  const [wateringRecords, setWateringRecords] = useState<AdminWateringRecord[]>([]);
  const [fertilizerRecords, setFertilizerRecords] = useState<AdminFertilizerRecord[]>([]);

  // Search & filter states
  const [userSearch, setUserSearch] = useState("");
  const [plantSearch, setPlantSearch] = useState("");
  const [plantCategoryFilter, setPlantCategoryFilter] = useState("All");
  const [diseaseStatusFilter, setDiseaseStatusFilter] = useState("All");
  const [scheduleSubTab, setScheduleSubTab] = useState<"watering" | "fertilization">("watering");

  // Modals
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [selectedScan, setSelectedScan] = useState<AdminDiseaseRecord | null>(null);
  const [plantModalOpen, setPlantModalOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState<AdminPlantRecord | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Plant form state
  const [formOwnerId, setFormOwnerId] = useState("");
  const [formName, setFormName] = useState("");
  const [formScientific, setFormScientific] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formSoil, setFormSoil] = useState("Well-draining potting mix");
  const [formSunlight, setFormSunlight] = useState<SunlightLevel>("Bright Indirect");
  const [formFreq, setFormFreq] = useState(7);
  const [formHealth, setFormHealth] = useState<HealthStatus>("Healthy");
  const [formPhoto, setFormPhoto] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formBusy, setFormBusy] = useState(false);

  // Reports
  const [reportType, setReportType] = useState<ReportType>("users");
  const [reportData, setReportData] = useState<AdminReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3000);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, usr, pl, dr, sc] = await Promise.all([
        apiAdminOverview(),
        apiAdminUsers(),
        apiAdminPlants(),
        apiAdminDiseaseRecords(),
        apiAdminSchedules(),
      ]);
      setStats(ov.stats);
      setCategories(ov.categories);
      onCategoriesUpdated(ov.categories);
      setUsers(usr);
      setPlants(pl.plants);
      setDiseaseRecords(dr);
      setWateringRecords(sc.watering);
      setFertilizerRecords(sc.fertilization);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load administrator data.");
    } finally {
      setLoading(false);
    }
  }, [onCategoriesUpdated]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (tab !== "reports") return;
    let active = true;
    setReportLoading(true);
    void (async () => {
      try {
        const res = await apiAdminReport(reportType);
        if (active) setReportData(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not generate report.");
      } finally {
        if (active) setReportLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tab, reportType]);

  const handleLogout = async () => {
    await apiAdminLogout();
    onExit();
  };

  const handleToggleUserActive = async (user: AdminUserRecord) => {
    const next = !user.isActive;
    try {
      await apiAdminSetUserStatus(user.id, next);
      showToast(`${user.fullName} is now ${next ? "active" : "deactivated"}.`);
      await refreshAll();
      if (selectedUser && selectedUser.id === user.id) {
        setSelectedUser({ ...selectedUser, isActive: next });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update user status.");
    }
  };

  const openAddPlantModal = () => {
    setEditingPlant(null);
    setFormOwnerId(users[0]?.id || "");
    setFormName("");
    setFormScientific("");
    setFormCategory(categories[0] || "Indoor Plants");
    setFormLocation("");
    setFormSoil("Well-draining potting mix");
    setFormSunlight("Bright Indirect");
    setFormFreq(7);
    setFormHealth("Healthy");
    setFormPhoto(PHOTO_PRESETS[0].url);
    setFormNotes("");
    setPlantModalOpen(true);
  };

  const openEditPlantModal = (plant: AdminPlantRecord) => {
    setEditingPlant(plant);
    setFormOwnerId(plant.ownerId);
    setFormName(plant.name);
    setFormScientific(plant.scientificName || "");
    setFormCategory(plant.category);
    setFormLocation(plant.location);
    setFormSoil(plant.soilType);
    setFormSunlight(plant.sunlight);
    setFormFreq(plant.wateringFrequencyDays);
    setFormHealth(plant.healthStatus);
    setFormPhoto(plant.photoUrl);
    setFormNotes(plant.notes || "");
    setPlantModalOpen(true);
  };

  const handlePlantImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast("Choose an image smaller than 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePlant = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast("Please enter a plant name.");
      return;
    }
    setFormBusy(true);
    try {
      if (editingPlant) {
        await apiAdminUpdatePlant(editingPlant.ownerId, editingPlant.id, {
          name: formName.trim(),
          scientificName: formScientific.trim(),
          category: formCategory,
          location: formLocation.trim() || "Garden",
          soilType: formSoil.trim() || "Well-draining mix",
          sunlight: formSunlight,
          wateringFrequencyDays: formFreq,
          healthStatus: formHealth,
          photoUrl: formPhoto,
          notes: formNotes.trim(),
        });
        showToast(`Updated "${formName.trim()}".`);
      } else {
        if (!formOwnerId) {
          showToast("Select a user account for this plant.");
          return;
        }
        await apiAdminCreatePlant({
          ownerId: formOwnerId,
          name: formName.trim(),
          scientificName: formScientific.trim(),
          category: formCategory,
          plantingDate: new Date().toISOString().slice(0, 10),
          location: formLocation.trim() || "Garden",
          soilType: formSoil.trim() || "Well-draining mix",
          sunlight: formSunlight,
          wateringFrequencyDays: formFreq,
          healthStatus: formHealth,
          photoUrl: formPhoto,
          notes: formNotes.trim(),
        });
        showToast(`Added "${formName.trim()}".`);
      }
      setPlantModalOpen(false);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save plant.");
    } finally {
      setFormBusy(false);
    }
  };

  const handleDeletePlant = async (plant: AdminPlantRecord) => {
    try {
      await apiAdminDeletePlant(plant.ownerId, plant.id);
      showToast(`Deleted "${plant.name}".`);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not delete plant.");
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const updated = await apiAdminAddCategory(newCategoryName.trim());
      setCategories(updated);
      onCategoriesUpdated(updated);
      setNewCategoryName("");
      showToast("Category added.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not add category.");
    }
  };

  const handleRemoveCategory = async (name: string) => {
    try {
      const updated = await apiAdminDeleteCategory(name);
      setCategories(updated);
      onCategoriesUpdated(updated);
      showToast(`Removed "${name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not remove category.");
    }
  };

  const handleDeleteScan = async (rec: AdminDiseaseRecord) => {
    try {
      await apiAdminDeleteDiseaseRecord(rec.ownerId, rec.id);
      setSelectedScan(null);
      showToast("Disease detection record removed.");
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not remove record.");
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.mobile.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  const filteredPlants = useMemo(() => {
    const q = plantSearch.trim().toLowerCase();
    return plants.filter((p) => {
      const matchesCat = plantCategoryFilter === "All" || p.category === plantCategoryFilter;
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [plants, plantSearch, plantCategoryFilter]);

  const filteredDisease = useMemo(() => {
    if (diseaseStatusFilter === "All") return diseaseRecords;
    return diseaseRecords.filter((r) => r.healthStatus === diseaseStatusFilter);
  }, [diseaseRecords, diseaseStatusFilter]);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users },
    { id: "plants", label: "Plants", icon: Leaf },
    { id: "disease", label: "Disease Scans", icon: ScanSearch },
    { id: "schedules", label: "Schedules", icon: CalendarClock },
    { id: "reports", label: "Reports", icon: BarChart3 },
  ];

  const maxCategoryCount = Math.max(
    1,
    ...(stats?.categoryCounts.map((c) => c.count) || [1]),
  );

  return (
    <div className="min-h-screen bg-[#F4F8F4] flex flex-col lg:flex-row">
      {/* Dark Forest Admin Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0E2920] text-white px-4 py-6 z-30">
        <div className="px-2 mb-6">
          <BrandLogo size="sm" tone="light" />
          <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9ACBA8]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Workspace
          </div>
        </div>

        <nav className="flex-1 space-y-1" aria-label="Admin navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[42px] ${
                  active
                    ? "bg-[#1B4D3E] text-white"
                    : "text-[#CFE6D8] hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-white/15 space-y-2">
          <div className="px-2">
            <p className="text-sm font-semibold text-white truncate">{admin.fullName}</p>
            <p className="text-xs text-[#9ACBA8] truncate">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#F5B5C7] hover:bg-white/10 cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            Exit Admin Panel
          </button>
        </div>
      </aside>

      {/* Mobile Admin Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0E2920] text-white px-4 py-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo size="sm" tone="light" showWordmark={false} />
            <span className="font-display text-base font-semibold">Admin Portal</span>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5B5C7] px-3 py-1.5 rounded-lg bg-white/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  active ? "bg-[#1B4D3E] text-white" : "text-[#CFE6D8] bg-white/5"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8 space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-[#FDF3F6] border border-[#F2D0DA] text-sm text-[#C24E70] flex items-center justify-between">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loading && !stats ? (
            <div className="py-20 text-center text-sm text-[#4D6657]">
              Loading administrator workspace...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === "overview" && stats && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-[#14261C]">
                      Admin Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-[#4D6657]">
                      System overview across registered gardeners, plants, schedules, and AI leaf scans.
                    </p>
                  </div>

                  {/* 5 Core Admin KPIs */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    {[
                      { label: "Total Users", value: stats.totalUsers, sub: `${stats.activeUsers} active`, icon: Users },
                      { label: "Total Plants", value: stats.totalPlants, sub: `${categories.length} categories`, icon: Leaf },
                      { label: "Disease Records", value: stats.totalScans, sub: "AI leaf analyses", icon: ScanSearch },
                      { label: "Watering Schedules", value: stats.totalWateringSchedules, sub: "Active plans", icon: Droplets },
                      { label: "Fertilization Plans", value: stats.totalFertilizerSchedules, sub: "Scheduled feeds", icon: Sprout },
                    ].map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <div
                          key={kpi.label}
                          className="bg-white border border-[#DCE7DF] rounded-2xl p-5 flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-[#4D6657]">{kpi.label}</p>
                            <Icon className="w-4 h-4 text-[#1B4D3E]" />
                          </div>
                          <p className="mt-2 font-display text-3xl font-semibold text-[#14261C] tabular-nums">
                            {kpi.value}
                          </p>
                          <p className="mt-1 text-xs text-[#6B8275]">{kpi.sub}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Category Breakdown */}
                    <section className="lg:col-span-7 bg-white border border-[#DCE7DF] rounded-3xl p-6">
                      <h2 className="font-display text-xl font-semibold text-[#14261C]">
                        Plants by Category
                      </h2>
                      <p className="text-xs text-[#4D6657] mt-0.5 mb-5">
                        Distribution across active managed categories.
                      </p>
                      <div className="space-y-3.5">
                        {stats.categoryCounts.map((item) => (
                          <div key={item.category} className="space-y-1.5">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium text-[#14261C]">{item.category}</span>
                              <span className="text-[#4D6657] tabular-nums">{item.count}</span>
                            </div>
                            <div className="h-2.5 bg-[#EAF2EC] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#1B4D3E] rounded-full transition-all"
                                style={{ width: `${Math.round((item.count / maxCategoryCount) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Recent Activity Feed */}
                    <section className="lg:col-span-5 bg-white border border-[#DCE7DF] rounded-3xl p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Activity className="w-4.5 h-4.5 text-[#1B4D3E]" />
                        <h2 className="font-display text-xl font-semibold text-[#14261C]">
                          Recent Activity
                        </h2>
                      </div>
                      {stats.recentActivities.length === 0 ? (
                        <p className="text-sm text-[#4D6657]">No recent plant care activity logged yet.</p>
                      ) : (
                        <ul className="divide-y divide-[#EAF2EC]">
                          {stats.recentActivities.slice(0, 7).map((act) => (
                            <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                              <div className="flex justify-between gap-2">
                                <p className="text-sm font-medium text-[#14261C]">{act.title}</p>
                                <span className="text-[11px] text-[#6B8275] whitespace-nowrap">
                                  {formatRelative(act.timestamp)}
                                </span>
                              </div>
                              <p className="text-xs text-[#4D6657] mt-0.5">
                                {act.ownerName} · {act.detail}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {/* USERS TAB */}
              {tab === "users" && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#14261C]">
                        User Management
                      </h1>
                      <p className="mt-1 text-sm text-[#4D6657]">
                        Search registered accounts, inspect activity counts, and activate or deactivate access.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name, email, mobile..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-[#F4F8F4] text-xs uppercase tracking-wider text-[#4D6657]">
                          <tr>
                            <th className="px-5 py-3.5 font-semibold">User</th>
                            <th className="px-5 py-3.5 font-semibold">Mobile</th>
                            <th className="px-5 py-3.5 font-semibold">Plants</th>
                            <th className="px-5 py-3.5 font-semibold">Scans</th>
                            <th className="px-5 py-3.5 font-semibold">Status</th>
                            <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAF2EC]">
                          {filteredUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-[#F9FCF9]">
                              <td className="px-5 py-4">
                                <p className="font-semibold text-[#14261C]">{user.fullName}</p>
                                <p className="text-xs text-[#4D6657]">{user.email}</p>
                              </td>
                              <td className="px-5 py-4 text-[#4D6657] tabular-nums">{user.mobile}</td>
                              <td className="px-5 py-4 font-medium tabular-nums">{user.plantCount}</td>
                              <td className="px-5 py-4 font-medium tabular-nums">{user.scanCount}</td>
                              <td className="px-5 py-4">
                                <span
                                  className={`text-xs font-semibold ${
                                    user.isActive ? "text-[#1B4D3E]" : "text-[#C24E70]"
                                  }`}
                                >
                                  {user.isActive ? "Active" : "Deactivated"}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedUser(user)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DCE7DF] text-xs font-medium text-[#14261C] hover:bg-[#EAF2EC] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleUserActive(user)}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                                    user.isActive
                                      ? "bg-[#FDF3F6] text-[#C24E70] hover:bg-[#FAE4EC]"
                                      : "bg-[#EAF2EC] text-[#1B4D3E] hover:bg-[#DCEAE0]"
                                  }`}
                                >
                                  {user.isActive ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5" />
                                      Deactivate
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5" />
                                      Activate
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          ))}
                          {filteredUsers.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-5 py-10 text-center text-[#4D6657]">
                                No users match your search.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* PLANTS & CATEGORIES TAB */}
              {tab === "plants" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#14261C]">
                        Plant Management
                      </h1>
                      <p className="mt-1 text-sm text-[#4D6657]">
                        Add, edit, delete plants, upload images, and manage plant categories.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddPlantModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
                    >
                      <Plus className="w-4 h-4" />
                      Add Plant
                    </button>
                  </div>

                  {/* Category Manager */}
                  <section className="bg-white border border-[#DCE7DF] rounded-3xl p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-[#1B4D3E]" />
                        <h2 className="font-display text-lg font-semibold text-[#14261C]">
                          Managed Categories
                        </h2>
                      </div>
                      <form onSubmit={handleAddCategory} className="flex gap-2">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="New category name"
                          className="px-3.5 py-2 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-sm font-semibold hover:bg-[#DCEAE0] cursor-pointer whitespace-nowrap"
                        >
                          Add
                        </button>
                      </form>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F8F4] border border-[#DCE7DF] text-xs font-medium text-[#14261C]"
                        >
                          {cat}
                          {categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveCategory(cat)}
                              aria-label={`Remove ${cat}`}
                              className="text-[#6B8275] hover:text-[#C24E70] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </section>

                  {/* Search & Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={plantSearch}
                        onChange={(e) => setPlantSearch(e.target.value)}
                        placeholder="Search plant name, owner, or location..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm"
                      />
                    </div>
                    <select
                      value={plantCategoryFilter}
                      onChange={(e) => setPlantCategoryFilter(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm min-h-[42px]"
                    >
                      <option value="All">All Categories</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredPlants.map((plant) => (
                      <article
                        key={`${plant.ownerId}-${plant.id}`}
                        className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden flex flex-col"
                      >
                        <div className="h-40 bg-[#EAF2EC] overflow-hidden">
                          <PlantPhoto
                            src={plant.photoUrl}
                            fallbackKey={plant.category === "Flowering Plants" ? "rose" : plant.category === "Succulents" ? "snake" : "monstera"}
                            alt={plant.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <p className="text-xs text-[#4D6657]">
                              {plant.category} · {plant.healthStatus}
                            </p>
                            <h3 className="mt-0.5 font-display text-lg font-semibold text-[#14261C]">
                              {plant.name}
                            </h3>
                            <p className="text-xs text-[#4D6657] mt-1">
                              Owner: <span className="font-medium text-[#14261C]">{plant.ownerName}</span> · {plant.location}
                            </p>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAF2EC]">
                            <button
                              type="button"
                              onClick={() => openEditPlantModal(plant)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2EC] text-[#1B4D3E] text-xs font-medium hover:bg-[#DCEAE0] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeletePlant(plant)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF3F6] text-[#C24E70] text-xs font-medium hover:bg-[#FAE4EC] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* DISEASE RECORDS TAB */}
              {tab === "disease" && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#14261C]">
                        Disease Detection Records
                      </h1>
                      <p className="mt-1 text-sm text-[#4D6657]">
                        Review uploaded leaf photos and AI plant health assessments across all users.
                      </p>
                    </div>
                    <select
                      value={diseaseStatusFilter}
                      onChange={(e) => setDiseaseStatusFilter(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-white text-sm"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Healthy">Healthy</option>
                      <option value="Needs Attention">Needs Attention</option>
                      <option value="Diseased">Diseased</option>
                      <option value="Unclear">Unclear</option>
                    </select>
                  </div>

                  {filteredDisease.length === 0 ? (
                    <div className="bg-white border border-[#DCE7DF] rounded-3xl p-12 text-center">
                      <ScanSearch className="w-10 h-10 text-[#9ACBA8] mx-auto mb-3" />
                      <h2 className="font-display text-xl font-semibold text-[#14261C]">
                        No detection records yet
                      </h2>
                      <p className="mt-1 text-sm text-[#4D6657] max-w-md mx-auto">
                        When users run a real leaf scan in Disease Detection, the uploaded photograph and diagnosis appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredDisease.map((rec) => (
                        <article
                          key={`${rec.ownerId}-${rec.id}`}
                          className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden flex flex-col"
                        >
                          <div className="h-44 bg-[#EAF2EC] overflow-hidden">
                            <img
                              src={rec.imageUrl}
                              alt={rec.plantName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-semibold text-[#1B4D3E]">{rec.healthStatus}</span>
                                <span className="text-[#6B8275] tabular-nums">{rec.confidence}%</span>
                              </div>
                              <h3 className="mt-1 font-display text-lg font-semibold text-[#14261C]">
                                {rec.diseaseName}
                              </h3>
                              <p className="text-xs text-[#4D6657] mt-0.5">
                                {rec.plantName} · By {rec.ownerName}
                              </p>
                            </div>
                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EAF2EC]">
                              <button
                                type="button"
                                onClick={() => setSelectedScan(rec)}
                                className="px-3 py-1.5 rounded-lg bg-[#EAF2EC] text-[#1B4D3E] text-xs font-medium cursor-pointer"
                              >
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteScan(rec)}
                                className="px-3 py-1.5 rounded-lg bg-[#FDF3F6] text-[#C24E70] text-xs font-medium cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SCHEDULES TAB */}
              {tab === "schedules" && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#14261C]">
                        Schedule Management
                      </h1>
                      <p className="mt-1 text-sm text-[#4D6657]">
                        View watering and fertilization schedules across all user collections.
                      </p>
                    </div>
                    <div className="inline-flex rounded-xl bg-white border border-[#DCE7DF] p-1">
                      <button
                        type="button"
                        onClick={() => setScheduleSubTab("watering")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                          scheduleSubTab === "watering"
                            ? "bg-[#1B4D3E] text-white"
                            : "text-[#4D6657]"
                        }`}
                      >
                        Watering ({wateringRecords.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleSubTab("fertilization")}
                        className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                          scheduleSubTab === "fertilization"
                            ? "bg-[#1B4D3E] text-white"
                            : "text-[#4D6657]"
                        }`}
                      >
                        Fertilization ({fertilizerRecords.length})
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden">
                    <div className="overflow-x-auto">
                      {scheduleSubTab === "watering" ? (
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#F4F8F4] text-xs uppercase tracking-wider text-[#4D6657]">
                            <tr>
                              <th className="px-5 py-3.5 font-semibold">Plant</th>
                              <th className="px-5 py-3.5 font-semibold">Owner</th>
                              <th className="px-5 py-3.5 font-semibold">Next Date</th>
                              <th className="px-5 py-3.5 font-semibold">Frequency</th>
                              <th className="px-5 py-3.5 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAF2EC]">
                            {wateringRecords.map((item) => {
                              const st = getWateringStatus(item.schedule);
                              return (
                                <tr key={`${item.ownerId}-${item.schedule.id}`}>
                                  <td className="px-5 py-3.5 font-semibold text-[#14261C]">{item.plantName}</td>
                                  <td className="px-5 py-3.5 text-[#4D6657]">{item.ownerName}</td>
                                  <td className="px-5 py-3.5 tabular-nums text-[#4D6657]">
                                    {item.schedule.nextWateringDate} · {item.schedule.reminderTime}
                                  </td>
                                  <td className="px-5 py-3.5 tabular-nums">Every {item.schedule.frequencyDays}d</td>
                                  <td className="px-5 py-3.5">
                                    <span
                                      className={`text-xs font-semibold ${
                                        st === "Overdue"
                                          ? "text-[#C24E70]"
                                          : st === "Due Today"
                                            ? "text-[#A87A14]"
                                            : "text-[#1B4D3E]"
                                      }`}
                                    >
                                      {st}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#F4F8F4] text-xs uppercase tracking-wider text-[#4D6657]">
                            <tr>
                              <th className="px-5 py-3.5 font-semibold">Plant</th>
                              <th className="px-5 py-3.5 font-semibold">Owner</th>
                              <th className="px-5 py-3.5 font-semibold">Fertilizer</th>
                              <th className="px-5 py-3.5 font-semibold">Next Date</th>
                              <th className="px-5 py-3.5 font-semibold">Quantity</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAF2EC]">
                            {fertilizerRecords.map((item) => (
                              <tr key={`${item.ownerId}-${item.schedule.id}`}>
                                <td className="px-5 py-3.5 font-semibold text-[#14261C]">{item.plantName}</td>
                                <td className="px-5 py-3.5 text-[#4D6657]">{item.ownerName}</td>
                                <td className="px-5 py-3.5 text-[#14261C]">
                                  {item.schedule.fertilizerName} ({item.schedule.fertilizerType})
                                </td>
                                <td className="px-5 py-3.5 tabular-nums text-[#4D6657]">{item.schedule.nextDate}</td>
                                <td className="px-5 py-3.5 text-[#4D6657]">{item.schedule.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* REPORTS TAB */}
              {tab === "reports" && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="font-display text-3xl font-semibold text-[#14261C]">Reports</h1>
                      <p className="mt-1 text-sm text-[#4D6657]">
                        Preview live platform reports and export CSV spreadsheets for documentation.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void apiAdminDownloadCsv(reportType)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
                    >
                      <Download className="w-4 h-4" />
                      Download CSV Report
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {(
                      [
                        { id: "users", label: "User Report", desc: "Accounts, status, counts" },
                        { id: "plants", label: "Plant Report", desc: "Catalog & health states" },
                        { id: "disease", label: "Disease Report", desc: "AI leaf scan records" },
                        { id: "activity", label: "Activity Report", desc: "Watering & care logs" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReportType(opt.id)}
                        className={`text-left p-4 rounded-2xl border cursor-pointer transition-colors ${
                          reportType === opt.id
                            ? "bg-[#1B4D3E] border-[#1B4D3E] text-white"
                            : "bg-white border-[#DCE7DF] text-[#14261C] hover:bg-[#EAF2EC]"
                        }`}
                      >
                        <p className="text-sm font-semibold">{opt.label}</p>
                        <p
                          className={`text-xs mt-1 ${
                            reportType === opt.id ? "text-[#CFE6D8]" : "text-[#4D6657]"
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden">
                    {reportLoading || !reportData ? (
                      <div className="p-12 text-center text-sm text-[#4D6657]">
                        Generating report...
                      </div>
                    ) : reportData.rows.length === 0 ? (
                      <div className="p-12 text-center text-sm text-[#4D6657]">
                        No records available for this report yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#F4F8F4] text-xs uppercase tracking-wider text-[#4D6657]">
                            <tr>
                              {reportData.headers.map((h) => (
                                <th key={h} className="px-5 py-3.5 font-semibold whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EAF2EC]">
                            {reportData.rows.map((row, idx) => (
                              <tr key={idx}>
                                {row.map((cell, ci) => (
                                  <td key={ci} className="px-5 py-3.5 text-[#14261C] whitespace-nowrap">
                                    {String(cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* User Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">User Details</h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-display text-2xl font-semibold text-[#14261C]">
                {selectedUser.fullName}
              </p>
              <p className="text-[#4D6657]">{selectedUser.email}</p>
              <p className="text-[#4D6657] tabular-nums">{selectedUser.mobile}</p>
              <p className="text-xs text-[#6B8275]">Joined {selectedUser.createdAt.slice(0, 10)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-[#F4F8F4]">
                <p className="text-xs text-[#4D6657]">Plants</p>
                <p className="font-display text-2xl font-semibold tabular-nums">{selectedUser.plantCount}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F4F8F4]">
                <p className="text-xs text-[#4D6657]">Disease Scans</p>
                <p className="font-display text-2xl font-semibold tabular-nums">{selectedUser.scanCount}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleToggleUserActive(selectedUser)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  selectedUser.isActive
                    ? "bg-[#FDF3F6] text-[#C24E70]"
                    : "bg-[#1B4D3E] text-white"
                }`}
              >
                {selectedUser.isActive ? "Deactivate User" : "Activate User"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Plant Modal */}
      {plantModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-[#EAF2EC] px-6 py-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                {editingPlant ? "Edit Plant" : "Add Plant"}
              </h2>
              <button
                type="button"
                onClick={() => setPlantModalOpen(false)}
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePlant} className="p-6 space-y-4">
              {!editingPlant && (
                <div>
                  <label className="block text-sm font-medium text-[#14261C] mb-1">
                    Assign to User
                  </label>
                  <select
                    value={formOwnerId}
                    onChange={(e) => setFormOwnerId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#EAF2EC] shrink-0">
                  <PlantPhoto
                    src={formPhoto}
                    fallbackKey={formCategory === "Flowering Plants" ? "rose" : formCategory === "Succulents" ? "snake" : "monstera"}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-xs font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    Upload Plant Image
                    <input type="file" accept="image/*" onChange={handlePlantImageUpload} className="sr-only" />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setFormPhoto(preset.url)}
                        className={`w-7 h-7 rounded-lg overflow-hidden border-2 cursor-pointer ${
                          formPhoto === preset.url ? "border-[#1B4D3E]" : "border-transparent"
                        }`}
                      >
                        <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Plant Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Location</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Living Room / Balcony"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Sunlight</label>
                  <select
                    value={formSunlight}
                    onChange={(e) => setFormSunlight(e.target.value as SunlightLevel)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  >
                    {SUNLIGHT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Water Every (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={formFreq}
                    onChange={(e) => setFormFreq(Number(e.target.value) || 7)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Health Status</label>
                  <select
                    value={formHealth}
                    onChange={(e) => setFormHealth(e.target.value as HealthStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                  >
                    {HEALTH_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPlantModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formBusy}
                  className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] disabled:opacity-60 cursor-pointer"
                >
                  {formBusy ? "Saving..." : editingPlant ? "Save Changes" : "Add Plant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Disease Record Detail Modal */}
      {selectedScan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-lg max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                {selectedScan.diseaseName}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedScan(null)}
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={selectedScan.imageUrl}
              alt={selectedScan.plantName}
              className="w-full h-52 object-cover rounded-2xl"
            />
            <div className="text-sm space-y-1">
              <p className="font-semibold text-[#1B4D3E]">
                {selectedScan.plantName} · {selectedScan.healthStatus} ({selectedScan.confidence}%)
              </p>
              <p className="text-xs text-[#6B8275]">
                Submitted by {selectedScan.ownerName} on {selectedScan.scannedAt.slice(0, 10)}
              </p>
              <p className="pt-2 text-[#355444] leading-relaxed">{selectedScan.summary}</p>
            </div>
            {selectedScan.recommendedTreatment.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#14261C] mb-1">Recommended Treatment</h3>
                <ul className="list-disc pl-5 text-sm text-[#355444] space-y-1">
                  {selectedScan.recommendedTreatment.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleDeleteScan(selectedScan)}
                className="px-4 py-2 rounded-xl bg-[#FDF3F6] text-[#C24E70] text-sm font-medium cursor-pointer"
              >
                Delete Record
              </button>
              <button
                type="button"
                onClick={() => setSelectedScan(null)}
                className="px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-[#0E2920] text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#9ACBA8]" />
          {toast}
        </div>
      )}
    </div>
  );
}
