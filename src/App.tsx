import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarClock,
  Code2,
  Droplets,
  Home,
  Leaf,
  LogOut,
  ScanSearch,
  ShieldCheck,
  Sprout,
  User,
} from "lucide-react";
import type {
  AppDataBundle,
  AppNotification,
  AppScreen,
  DiseaseScanResult,
  FertilizerSchedule,
  LibraryPlant,
  NotificationPreferences,
  Plant,
  UserAccount,
  WateringSchedule,
} from "./types/plant";
import {
  addDaysToDateString,
  getTodayDateString,
  getWateringStatus,
} from "./utils/plantLogic";
import {
  clearSession,
  getBrowserNotifsEnabled,
  isOnboardingDone,
  loadNotificationPreferences,
  markOnboardingDone,
  requestLocalNotificationPermission,
  saveNotificationPreferences,
  sendLocalNotification,
  setBrowserNotifsEnabled,
} from "./utils/storage";
import {
  apiChangePassword,
  apiDemoLogin,
  apiLogoutUser,
  apiSaveUserData,
  apiUpdateProfile,
  fetchCategories,
  type AdminIdentity,
} from "./utils/api";
import { BrandLogo } from "./components/BrandLogo";
import { SplashScreen } from "./components/SplashScreen";
import { OnboardingScreen } from "./components/OnboardingScreen";
import { AuthScreen } from "./components/AuthScreen";
import { AdminAuthScreen } from "./components/AdminAuthScreen";
import { AdminPanel } from "./components/AdminPanel";
import { DashboardView } from "./components/DashboardView";
import { PlantsView } from "./components/PlantsView";
import { RemindersView } from "./components/RemindersView";
import { WateringView } from "./components/WateringView";
import { FertilizationView } from "./components/FertilizationView";
import { DiseaseDetectionView } from "./components/DiseaseDetectionView";
import { LibraryView } from "./components/LibraryView";
import { NotificationsView } from "./components/NotificationsView";
import { CodeExportView } from "./components/CodeExportView";
import { ProfileView } from "./components/ProfileView";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineIndicator } from "./components/OfflineIndicator";

type FlowStage = "splash" | "onboarding" | "auth" | "app" | "admin-auth" | "admin-panel";

const EMPTY_DATA: AppDataBundle = {
  plants: [],
  wateringSchedules: [],
  wateringLogs: [],
  fertilizerSchedules: [],
  fertilizerLogs: [],
  diseaseHistory: [],
  notifications: [],
  activities: [],
};

export default function App() {
  const [stage, setStage] = useState<FlowStage>("splash");
  const [activeUser, setActiveUser] = useState<UserAccount | null>(null);
  const [activeAdmin, setActiveAdmin] = useState<AdminIdentity | null>(null);
  const [data, setData] = useState<AppDataBundle>(EMPTY_DATA);
  const [screen, setScreen] = useState<AppScreen>("dashboard");
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [scanPlantId, setScanPlantId] = useState<string | null>(null);
  const [browserNotifs, setBrowserNotifs] = useState<boolean>(getBrowserNotifsEnabled);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(loadNotificationPreferences);
  const [toast, setToast] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  // Boot check: support ?admin=1 for direct admin portal access and ?autostart=1 for rapid verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("admin") === "1") {
      setStage("admin-auth");
      return;
    }

    void fetchCategories().catch(() => {});

    if (params.get("autostart") === "1") {
      void (async () => {
        try {
          const res = await apiDemoLogin();
          markOnboardingDone();
          setActiveUser(res.user);
          setData(res.data);
          setStage("app");
        } catch {
          setStage("auth");
        }
      })();
    }
  }, []);

  // Persist user data to the Express server whenever it changes (debounced)
  const updateData = useCallback(
    (updater: (prev: AppDataBundle) => AppDataBundle) => {
      setData((prev) => {
        const next = updater(prev);
        if (activeUser) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            void apiSaveUserData(next).catch(() => {
              showToast("Could not sync latest changes to server.");
            });
          }, 200);
        }
        return next;
      });
    },
    [activeUser, showToast],
  );

  const handleSplashContinue = useCallback(() => {
    if (activeUser) {
      setStage("app");
      return;
    }
    if (isOnboardingDone()) {
      setStage("auth");
    } else {
      setStage("onboarding");
    }
  }, [activeUser]);

  const handleOnboardingFinish = useCallback(() => {
    markOnboardingDone();
    setStage("auth");
  }, []);

  const handleAuthenticated = useCallback(
    (user: UserAccount, _remember: boolean, serverData?: AppDataBundle) => {
      setActiveUser(user);
      setData(serverData || EMPTY_DATA);
      setScreen("dashboard");
      setStage("app");
    },
    [],
  );

  const handleLogout = useCallback(() => {
    void apiLogoutUser();
    clearSession();
    setActiveUser(null);
    setData(EMPTY_DATA);
    setScreen("dashboard");
    setStage("auth");
  }, []);

  const handleOpenAdminPortal = useCallback(() => {
    setStage("admin-auth");
  }, []);

  const handleAdminAuthenticated = useCallback((admin: AdminIdentity) => {
    setActiveAdmin(admin);
    setStage("admin-panel");
  }, []);

  const handleExitAdmin = useCallback(() => {
    setActiveAdmin(null);
    setStage(activeUser ? "app" : "auth");
  }, [activeUser]);

  const handleNavigate = useCallback((target: AppScreen, plantId?: string) => {
    setScreen(target);
    if (target === "plants" && plantId) {
      setSelectedPlantId(plantId);
    }
    if (target !== "disease") {
      setScanPlantId(null);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleToggleBrowserNotifs = useCallback(async () => {
    if (browserNotifs) {
      setBrowserNotifsEnabled(false);
      setBrowserNotifs(false);
      showToast("Browser watering alerts paused.");
      return;
    }
    const permission = await requestLocalNotificationPermission();
    if (permission === "granted") {
      setBrowserNotifsEnabled(true);
      setBrowserNotifs(true);
      showToast("Local reminder notifications enabled.");
    } else if (permission === "unsupported") {
      showToast("This browser does not support desktop notifications.");
    } else {
      showToast("Notification permission was not granted.");
    }
  }, [browserNotifs, showToast]);

  // Plant CRUD handlers
  const handleAddPlant = useCallback(
    (payload: Omit<Plant, "id" | "createdAt">) => {
      const id = `plant-${Date.now()}`;
      const newPlant: Plant = {
        ...payload,
        id,
        createdAt: new Date().toISOString(),
      };
      const newSchedule: WateringSchedule = {
        id: `ws-${Date.now()}`,
        plantId: id,
        startDate: getTodayDateString(),
        nextWateringDate: addDaysToDateString(getTodayDateString(), payload.wateringFrequencyDays),
        frequencyDays: payload.wateringFrequencyDays,
        reminderTime: "08:00",
        notes: `Water every ${payload.wateringFrequencyDays} days.`,
      };
      updateData((prev) => ({
        ...prev,
        plants: [newPlant, ...prev.plants],
        wateringSchedules: [newSchedule, ...prev.wateringSchedules],
        activities: [
          {
            id: `act-${Date.now()}`,
            kind: "plant",
            title: `Added ${newPlant.name}`,
            detail: `${newPlant.category} · ${newPlant.sunlight} · Every ${newPlant.wateringFrequencyDays} days`,
            timestamp: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      showToast(`Added "${newPlant.name}" and scheduled watering.`);
    },
    [updateData, showToast],
  );

  const handleUpdatePlant = useCallback(
    (updated: Plant) => {
      updateData((prev) => ({
        ...prev,
        plants: prev.plants.map((p) => (p.id === updated.id ? updated : p)),
        activities: [
          {
            id: `act-${Date.now()}`,
            kind: "plant",
            title: `Updated ${updated.name}`,
            detail: `${updated.location} · ${updated.healthStatus}`,
            timestamp: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      showToast(`Saved changes to "${updated.name}".`);
    },
    [updateData, showToast],
  );

  const handleDeletePlant = useCallback(
    (plantId: string) => {
      updateData((prev) => ({
        ...prev,
        plants: prev.plants.filter((p) => p.id !== plantId),
        wateringSchedules: prev.wateringSchedules.filter((ws) => ws.plantId !== plantId),
        fertilizerSchedules: prev.fertilizerSchedules.filter((fs) => fs.plantId !== plantId),
      }));
      showToast("Plant removed from your collection.");
    },
    [updateData, showToast],
  );

  const handleAddFromLibrary = useCallback(
    (lib: LibraryPlant) => {
      handleAddPlant({
        name: lib.name,
        scientificName: lib.scientificName,
        photoUrl: lib.photoUrl || "",
        category: lib.category,
        plantingDate: getTodayDateString(),
        location: lib.category === "Outdoor Plants" ? "Garden Balcony" : "Living Room",
        soilType: lib.soilRequirements.split(",")[0] || "Well-draining mix",
        sunlight: lib.sunlightRequirements,
        wateringFrequencyDays: lib.wateringFrequencyDays,
        healthStatus: "Healthy",
        notes: lib.description,
      });
    },
    [handleAddPlant],
  );

  // Watering handlers
  const handleAddWateringSchedule = useCallback(
    (schedule: Omit<WateringSchedule, "id">) => {
      const plant = data.plants.find((p) => p.id === schedule.plantId);
      const item: WateringSchedule = { ...schedule, id: `ws-${Date.now()}` };
      updateData((prev) => ({
        ...prev,
        wateringSchedules: [item, ...prev.wateringSchedules],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            kind: "watering",
            title: `Reminder set: ${plant?.name || "Plant"}`,
            message: `Next watering on ${item.nextWateringDate} at ${item.reminderTime}.`,
            timestamp: new Date().toISOString(),
            read: false,
            relatedPlantId: item.plantId,
          },
          ...prev.notifications,
        ],
      }));
      showToast("Watering reminder saved.");
    },
    [data.plants, updateData, showToast],
  );

  const handleCompleteWatering = useCallback(
    (scheduleId: string) => {
      const today = getTodayDateString();
      const nowTime = new Date().toTimeString().slice(0, 5);
      updateData((prev) => {
        const ws = prev.wateringSchedules.find((s) => s.id === scheduleId);
        if (!ws) return prev;
        const plant = prev.plants.find((p) => p.id === ws.plantId);
        const nextDate = addDaysToDateString(today, ws.frequencyDays);
        if (plant) {
          sendLocalNotification(
            `Watered ${plant.name}`,
            `Next reminder scheduled for ${nextDate}.`,
          );
        }
        return {
          ...prev,
          wateringSchedules: prev.wateringSchedules.map((s) =>
            s.id === scheduleId
              ? { ...s, lastCompletedDate: today, nextWateringDate: nextDate }
              : s,
          ),
          wateringLogs: [
            {
              id: `wl-${Date.now()}`,
              plantId: ws.plantId,
              scheduleId: ws.id,
              date: today,
              time: nowTime,
              notes: ws.notes || "Watering completed.",
            },
            ...prev.wateringLogs,
          ],
          activities: [
            {
              id: `act-${Date.now()}`,
              kind: "watering",
              title: `Watered ${plant?.name || "Plant"}`,
              detail: `Next watering set for ${nextDate}`,
              timestamp: new Date().toISOString(),
            },
            ...prev.activities,
          ],
        };
      });
      showToast("Marked as watered and updated next reminder.");
    },
    [updateData, showToast],
  );

  const handleQuickWaterByPlant = useCallback(
    (plantId: string) => {
      const schedule = data.wateringSchedules.find((s) => s.plantId === plantId);
      if (schedule) {
        handleCompleteWatering(schedule.id);
        return;
      }
      const today = getTodayDateString();
      const nowTime = new Date().toTimeString().slice(0, 5);
      const plant = data.plants.find((p) => p.id === plantId);
      updateData((prev) => ({
        ...prev,
        wateringLogs: [
          {
            id: `wl-${Date.now()}`,
            plantId,
            date: today,
            time: nowTime,
            notes: "Quick watering logged from plant details.",
          },
          ...prev.wateringLogs,
        ],
        activities: [
          {
            id: `act-${Date.now()}`,
            kind: "watering",
            title: `Watered ${plant?.name || "Plant"}`,
            detail: `Logged at ${nowTime}`,
            timestamp: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      showToast("Watering logged.");
    },
    [data.plants, data.wateringSchedules, handleCompleteWatering, updateData, showToast],
  );

  const handleDeleteWateringSchedule = useCallback(
    (id: string) => {
      updateData((prev) => ({
        ...prev,
        wateringSchedules: prev.wateringSchedules.filter((s) => s.id !== id),
      }));
      showToast("Watering reminder removed.");
    },
    [updateData, showToast],
  );

  // Fertilization handlers
  const handleAddFertilizer = useCallback(
    (schedule: Omit<FertilizerSchedule, "id">) => {
      const item: FertilizerSchedule = { ...schedule, id: `fs-${Date.now()}` };
      updateData((prev) => ({
        ...prev,
        fertilizerSchedules: [item, ...prev.fertilizerSchedules],
      }));
      showToast("Fertilizer schedule added.");
    },
    [updateData, showToast],
  );

  const handleUpdateFertilizer = useCallback(
    (updated: FertilizerSchedule) => {
      updateData((prev) => ({
        ...prev,
        fertilizerSchedules: prev.fertilizerSchedules.map((s) =>
          s.id === updated.id ? updated : s,
        ),
      }));
      showToast("Fertilizer schedule updated.");
    },
    [updateData, showToast],
  );

  const handleDeleteFertilizer = useCallback(
    (id: string) => {
      updateData((prev) => ({
        ...prev,
        fertilizerSchedules: prev.fertilizerSchedules.filter((s) => s.id !== id),
      }));
      showToast("Fertilizer schedule deleted.");
    },
    [updateData, showToast],
  );

  const handleCompleteFertilizer = useCallback(
    (scheduleId: string) => {
      const today = getTodayDateString();
      updateData((prev) => {
        const fs = prev.fertilizerSchedules.find((s) => s.id === scheduleId);
        if (!fs) return prev;
        const plant = prev.plants.find((p) => p.id === fs.plantId);
        const nextDate = addDaysToDateString(today, fs.frequencyDays);
        return {
          ...prev,
          fertilizerSchedules: prev.fertilizerSchedules.map((s) =>
            s.id === scheduleId ? { ...s, lastCompletedDate: today, nextDate } : s,
          ),
          fertilizerLogs: [
            {
              id: `fl-${Date.now()}`,
              plantId: fs.plantId,
              scheduleId: fs.id,
              fertilizerName: fs.fertilizerName,
              fertilizerType: fs.fertilizerType,
              quantity: fs.quantity,
              date: today,
              notes: fs.instructions,
            },
            ...prev.fertilizerLogs,
          ],
          activities: [
            {
              id: `act-${Date.now()}`,
              kind: "fertilization",
              title: `Fertilized ${plant?.name || "Plant"}`,
              detail: `Applied ${fs.fertilizerName} (${fs.quantity})`,
              timestamp: new Date().toISOString(),
            },
            ...prev.activities,
          ],
        };
      });
      showToast("Fertilization recorded and next date updated.");
    },
    [updateData, showToast],
  );

  // Disease detection handlers
  const handleSaveScanResult = useCallback(
    (result: DiseaseScanResult) => {
      const notif: AppNotification = {
        id: `notif-${Date.now()}`,
        kind: "disease",
        title: `Leaf scan: ${result.plantName}`,
        message: `${result.diseaseName} (${result.healthStatus})`,
        timestamp: result.scannedAt,
        read: false,
        relatedPlantId: result.plantId,
      };
      updateData((prev) => ({
        ...prev,
        diseaseHistory: [result, ...prev.diseaseHistory],
        plants:
          result.plantId && result.healthStatus !== "Unclear"
            ? prev.plants.map((p) =>
                p.id === result.plantId ? { ...p, healthStatus: result.healthStatus as Plant["healthStatus"] } : p,
              )
            : prev.plants,
        notifications: [notif, ...prev.notifications],
        activities: [
          {
            id: `act-${Date.now()}`,
            kind: "disease",
            title: `Scanned ${result.plantName}`,
            detail: `Result: ${result.diseaseName} · ${result.healthStatus}`,
            timestamp: result.scannedAt,
          },
          ...prev.activities,
        ],
      }));
    },
    [updateData],
  );

  const handleDeleteScan = useCallback(
    (id: string) => {
      updateData((prev) => ({
        ...prev,
        diseaseHistory: prev.diseaseHistory.filter((s) => s.id !== id),
      }));
    },
    [updateData],
  );

  // Notifications handlers
  const handleMarkNotifRead = useCallback(
    (id: string) => {
      updateData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [updateData],
  );

  const handleMarkAllNotifsRead = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [updateData]);

  const handleClearNotifications = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      notifications: [],
    }));
    showToast("Notifications cleared.");
  }, [updateData, showToast]);

  const handleUpdateNotifPrefs = useCallback((nextPrefs: NotificationPreferences) => {
    setNotifPrefs(nextPrefs);
    saveNotificationPreferences(nextPrefs);
  }, []);

  const handleUpdateProfile = useCallback(
    async (updates: { fullName: string; email: string; mobile: string; avatarUrl?: string }) => {
      if (!activeUser) return;
      const updatedUser = await apiUpdateProfile(updates);
      setActiveUser(updatedUser);
      showToast("Profile updated.");
    },
    [activeUser, showToast],
  );

  const handleChangePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!activeUser) return;
      await apiChangePassword(currentPassword, newPassword);
      showToast("Password changed successfully.");
    },
    [activeUser, showToast],
  );

  const unreadCount = useMemo(
    () => data.notifications.filter((n) => !n.read).length,
    [data.notifications],
  );

  const overdueWateringCount = useMemo(
    () =>
      data.wateringSchedules.filter((ws) => {
        const status = getWateringStatus(ws);
        return status === "Overdue" || status === "Due Today";
      }).length,
    [data.wateringSchedules],
  );

  // Render separate Admin Portal screens (strictly isolated from user sessions)
  if (stage === "admin-auth") {
    return (
      <AdminAuthScreen
        onAuthenticated={handleAdminAuthenticated}
        onBackToApp={() => setStage(activeUser ? "app" : "auth")}
      />
    );
  }
  if (stage === "admin-panel" && activeAdmin) {
    return (
      <AdminPanel
        admin={activeAdmin}
        onExit={handleExitAdmin}
        onCategoriesUpdated={() => {}}
      />
    );
  }

  // Render pre-auth screens
  if (stage === "splash") {
    return <SplashScreen onContinue={handleSplashContinue} />;
  }
  if (stage === "onboarding") {
    return <OnboardingScreen onFinish={handleOnboardingFinish} />;
  }
  if (stage === "auth" || !activeUser) {
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        onOpenAdminPortal={handleOpenAdminPortal}
      />
    );
  }

  const sidebarItems: { id: AppScreen; label: string; icon: typeof Home; badge?: number }[] = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "plants", label: "My Plants", icon: Leaf, badge: data.plants.length || undefined },
    { id: "reminders", label: "Reminders", icon: CalendarClock, badge: overdueWateringCount || undefined },
    { id: "watering", label: "Watering", icon: Droplets },
    { id: "fertilization", label: "Fertilization", icon: Sprout },
    { id: "disease", label: "Disease Detection", icon: ScanSearch },
    { id: "library", label: "Plant Library", icon: BookOpen },
    { id: "notifications", label: "Notifications", icon: Bell, badge: unreadCount || undefined },
    { id: "code-export", label: "Code Export", icon: Code2 },
    { id: "profile", label: "Profile", icon: User },
  ];

  const mobileTabs: { id: AppScreen; label: string; icon: typeof Home; prominent?: boolean }[] = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "plants", label: "My Plants", icon: Leaf },
    { id: "disease", label: "Detect", icon: ScanSearch, prominent: true },
    { id: "reminders", label: "Reminders", icon: CalendarClock },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F8F4] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#DCE7DF] px-4 py-6 z-30">
        <div className="px-2 mb-8">
          <button
            type="button"
            onClick={() => handleNavigate("dashboard")}
            className="cursor-pointer"
          >
            <BrandLogo size="md" />
          </button>
        </div>

        <nav className="flex-1 space-y-1" aria-label="Main navigation">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[42px] ${
                  active
                    ? "bg-[#1B4D3E] text-white"
                    : "text-[#4D6657] hover:bg-[#EAF2EC] hover:text-[#14261C]"
                }`}
              >
                <span className="inline-flex items-center gap-3 whitespace-nowrap">
                  <Icon className="w-4.5 h-4.5 shrink-0" strokeWidth={1.8} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-xs tabular-nums ${
                      active ? "text-[#CFE6D8]" : "text-[#4D6657]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-6 pt-4 border-t border-[#EAF2EC]">
          <div className="px-2 mb-3 flex items-center gap-3">
            {activeUser.avatarUrl ? (
              <img
                src={activeUser.avatarUrl}
                alt={activeUser.fullName}
                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#DCE7DF]"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] font-display font-semibold flex items-center justify-center shrink-0">
                {activeUser.fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#14261C] truncate">
                {activeUser.fullName}
              </p>
              <p className="text-xs text-[#4D6657] truncate">{activeUser.email}</p>
            </div>
          </div>
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={handleOpenAdminPortal}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-[#1B4D3E] hover:bg-[#EAF2EC] cursor-pointer min-h-[40px] mb-1"
          >
            <ShieldCheck className="w-4 h-4" />
            Admin Portal
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-[#C24E70] hover:bg-[#FDF3F6] cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Top App Bar (56px, compact) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE7DF] px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavigate("dashboard")}
          className="cursor-pointer"
        >
          <BrandLogo size="sm" />
        </button>
        <div className="flex items-center gap-0.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => handleNavigate("code-export")}
            aria-label="Open code file export"
            className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <Code2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("notifications")}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#C24E70]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleNavigate("profile")}
            aria-label="Open profile"
            className="w-9 h-9 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-sm font-display font-semibold flex items-center justify-center cursor-pointer ml-1 overflow-hidden border border-[#DCE7DF]"
          >
            {activeUser.avatarUrl ? (
              <img src={activeUser.avatarUrl} alt={activeUser.fullName} className="w-full h-full object-cover" />
            ) : (
              activeUser.fullName.charAt(0).toUpperCase()
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
          {screen === "dashboard" && (
            <DashboardView
              user={activeUser}
              plants={data.plants}
              wateringSchedules={data.wateringSchedules}
              fertilizerSchedules={data.fertilizerSchedules}
              activities={data.activities}
              unreadCount={unreadCount}
              onNavigate={handleNavigate}
              onQuickWater={handleCompleteWatering}
            />
          )}

          {screen === "plants" && (
            <PlantsView
              plants={data.plants}
              wateringLogs={data.wateringLogs}
              fertilizerLogs={data.fertilizerLogs}
              diseaseHistory={data.diseaseHistory}
              initialSelectedPlantId={selectedPlantId}
              onClearInitialSelection={() => setSelectedPlantId(null)}
              onAddPlant={handleAddPlant}
              onUpdatePlant={handleUpdatePlant}
              onDeletePlant={handleDeletePlant}
              onQuickWaterPlant={handleQuickWaterByPlant}
              onScanPlant={(pid) => {
                setScanPlantId(pid);
                setScreen("disease");
              }}
            />
          )}

          {screen === "reminders" && (
            <RemindersView
              plants={data.plants}
              wateringSchedules={data.wateringSchedules}
              wateringLogs={data.wateringLogs}
              fertilizerSchedules={data.fertilizerSchedules}
              fertilizerLogs={data.fertilizerLogs}
              notifications={data.notifications}
              browserNotifsEnabled={browserNotifs}
              onToggleBrowserNotifs={() => void handleToggleBrowserNotifs()}
              onAddWateringSchedule={handleAddWateringSchedule}
              onCompleteWatering={handleCompleteWatering}
              onDeleteWateringSchedule={handleDeleteWateringSchedule}
              onAddFertilizer={handleAddFertilizer}
              onUpdateFertilizer={handleUpdateFertilizer}
              onDeleteFertilizer={handleDeleteFertilizer}
              onCompleteFertilizer={handleCompleteFertilizer}
              onMarkNotifRead={handleMarkNotifRead}
              onMarkAllNotifsRead={handleMarkAllNotifsRead}
              onClearNotifications={handleClearNotifications}
            />
          )}

          {screen === "watering" && (
            <WateringView
              plants={data.plants}
              schedules={data.wateringSchedules}
              logs={data.wateringLogs}
              browserNotifsEnabled={browserNotifs}
              onToggleBrowserNotifs={() => void handleToggleBrowserNotifs()}
              onAddSchedule={handleAddWateringSchedule}
              onCompleteSchedule={handleCompleteWatering}
              onDeleteSchedule={handleDeleteWateringSchedule}
            />
          )}

          {screen === "fertilization" && (
            <FertilizationView
              plants={data.plants}
              schedules={data.fertilizerSchedules}
              logs={data.fertilizerLogs}
              onAddSchedule={handleAddFertilizer}
              onUpdateSchedule={handleUpdateFertilizer}
              onDeleteSchedule={handleDeleteFertilizer}
              onCompleteSchedule={handleCompleteFertilizer}
            />
          )}

          {screen === "disease" && (
            <DiseaseDetectionView
              plants={data.plants}
              history={data.diseaseHistory}
              preselectedPlantId={scanPlantId}
              onSaveResult={handleSaveScanResult}
              onDeleteHistoryItem={handleDeleteScan}
            />
          )}

          {screen === "library" && (
            <LibraryView onAddToMyPlants={handleAddFromLibrary} />
          )}

          {screen === "notifications" && (
            <NotificationsView
              notifications={data.notifications}
              onMarkRead={handleMarkNotifRead}
              onMarkAllRead={handleMarkAllNotifsRead}
              onClearAll={handleClearNotifications}
            />
          )}

          {screen === "code-export" && (
            <CodeExportView
              plants={data.plants}
              wateringSchedules={data.wateringSchedules}
              fertilizerSchedules={data.fertilizerSchedules}
            />
          )}

          {screen === "profile" && (
            <ProfileView
              user={activeUser}
              plantCount={data.plants.length}
              scanCount={data.diseaseHistory.length}
              browserNotifsEnabled={browserNotifs}
              notifPrefs={notifPrefs}
              onToggleBrowserNotifs={() => void handleToggleBrowserNotifs()}
              onUpdateNotifPrefs={handleUpdateNotifPrefs}
              onUpdateProfile={handleUpdateProfile}
              onChangePassword={handleChangePassword}
              onOpenAdminPortal={handleOpenAdminPortal}
              onNavigate={handleNavigate}
              onLogout={handleLogout}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar with Prominent Center Disease Detection Button */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#DCE7DF] grid grid-cols-5 items-center"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = screen === item.id;
          if (item.prominent) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-label="Disease Detection"
                className="relative h-full flex flex-col items-center justify-end pb-2 cursor-pointer"
              >
                <span
                  className={`absolute -top-5 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg border-4 border-white transition-transform active:scale-95 ${
                    active
                      ? "bg-[#0E2920] text-[#9ACBA8]"
                      : "bg-[#1B4D3E] text-white"
                  }`}
                >
                  <Icon className="w-5.5 h-5.5" strokeWidth={2.1} />
                </span>
                <span
                  className={`text-[10px] font-semibold leading-tight whitespace-nowrap ${
                    active ? "text-[#1B4D3E]" : "text-[#4D6657]"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`h-full flex flex-col items-center justify-end pb-2 gap-1 cursor-pointer transition-colors relative ${
                active ? "text-[#1B4D3E]" : "text-[#6B8275]"
              }`}
            >
              <span className="relative">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.7} />
                {item.id === "reminders" && (overdueWateringCount > 0 || unreadCount > 0) && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#C24E70]" />
                )}
              </span>
              <span className="text-[10px] font-medium leading-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />

      {/* Non-intrusive toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 bg-[#143B2F] text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-lg animate-fade-up"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
