import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Bell,
  BookOpen,
  Camera,
  ChevronRight,
  Code2,
  Edit3,
  Info,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { AppScreen, NotificationPreferences, UserAccount } from "../types/plant";
import { PHOTO_PRESETS } from "../data/library";
import { BrandLogo } from "./BrandLogo";
import { PWAInstallButton } from "./PWAInstallButton";

type ActiveModal =
  | null
  | "edit-profile"
  | "change-password"
  | "notifications"
  | "privacy"
  | "about";

interface ProfileViewProps {
  user: UserAccount;
  plantCount: number;
  scanCount: number;
  browserNotifsEnabled: boolean;
  notifPrefs: NotificationPreferences;
  onToggleBrowserNotifs: () => void;
  onUpdateNotifPrefs: (prefs: NotificationPreferences) => void;
  onUpdateProfile: (updates: {
    fullName: string;
    email: string;
    mobile: string;
    avatarUrl?: string;
  }) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onOpenAdminPortal: () => void;
  onNavigate: (screen: AppScreen) => void;
  onLogout: () => void;
}

export function ProfileView({
  user,
  plantCount,
  scanCount,
  browserNotifsEnabled,
  notifPrefs,
  onToggleBrowserNotifs,
  onUpdateNotifPrefs,
  onUpdateProfile,
  onChangePassword,
  onOpenAdminPortal,
  onNavigate,
  onLogout,
}: ProfileViewProps) {
  const [modal, setModal] = useState<ActiveModal>(null);

  // Edit Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [mobile, setMobile] = useState(user.mobile);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user.avatarUrl);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

  // Change Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);

  const openEditProfile = () => {
    setFullName(user.fullName);
    setEmail(user.email);
    setMobile(user.mobile);
    setAvatarUrl(user.avatarUrl);
    setProfileErrors({});
    setModal("edit-profile");
  };

  const openChangePassword = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
    setModal("change-password");
  };

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileErrors((prev) => ({ ...prev, avatar: "Please choose an image file." }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileErrors((prev) => ({ ...prev, avatar: "Choose an image smaller than 2 MB." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
        setProfileErrors((prev) => {
          const next = { ...prev };
          delete next.avatar;
          return next;
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = "Enter your full name (at least 2 characters).";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
      errs.email = "Enter a valid email address.";
    }
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      errs.mobile = "Enter a valid mobile number (7–15 digits).";
    }
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }
    try {
      await onUpdateProfile({
        fullName: fullName.trim(),
        email: normalizedEmail,
        mobile: mobile.trim(),
        avatarUrl,
      });
      setModal(null);
    } catch (err) {
      setProfileErrors({
        email: err instanceof Error ? err.message : "Could not save profile updates.",
      });
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setModal(null);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setPasswordBusy(false);
    }
  };

  const renderAvatar = (src: string | undefined, name: string, sizeClass: string) =>
    src ? (
      <img
        src={src}
        alt={`${name} profile picture`}
        className={`${sizeClass} rounded-2xl object-cover border border-[#DCE7DF] shrink-0`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-2xl bg-[#1B4D3E] text-white flex items-center justify-center font-display font-semibold shrink-0`}
      >
        {name.charAt(0).toUpperCase()}
      </div>
    );

  const togglePref = (key: keyof NotificationPreferences) => {
    onUpdateNotifPrefs({ ...notifPrefs, [key]: !notifPrefs[key] });
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fade-up">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14261C]">Profile & Settings</h1>
        <p className="mt-1 text-sm text-[#4D6657]">
          Manage your profile details, security, notification preferences, and app info.
        </p>
      </div>

      {/* Profile Header Card */}
      <section
        className="bg-white border border-[#DCE7DF] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        aria-label="User profile"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            {renderAvatar(user.avatarUrl, user.fullName, "w-20 h-20 text-3xl")}
            <button
              type="button"
              onClick={openEditProfile}
              aria-label="Change profile picture"
              className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-white border border-[#DCE7DF] text-[#1B4D3E] hover:bg-[#EAF2EC] flex items-center justify-center cursor-pointer shadow-xs"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#14261C] truncate">
              {user.fullName}
            </h2>
            <p className="mt-1 text-sm text-[#4D6657] flex items-center gap-1.5 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
            <p className="mt-0.5 text-sm text-[#4D6657] flex items-center gap-1.5 tabular-nums">
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{user.mobile}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openEditProfile}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-sm font-medium hover:bg-[#DCEAE0] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Edit3 className="w-4 h-4" />
          Edit Profile
        </button>
      </section>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
          <p className="text-xs text-[#4D6657]">Plants Tracked</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#14261C] tabular-nums">
            {plantCount}
          </p>
        </div>
        <div className="bg-white border border-[#DCE7DF] rounded-2xl p-5">
          <p className="text-xs text-[#4D6657]">Disease Scans Saved</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#1B4D3E] tabular-nums">
            {scanCount}
          </p>
        </div>
      </div>

      {/* Settings Menu */}
      <section aria-label="Account and app settings">
        <h2 className="font-display text-xl font-semibold text-[#14261C] mb-3">Settings</h2>
        <div className="bg-white border border-[#DCE7DF] rounded-3xl overflow-hidden divide-y divide-[#EAF2EC]">
          <button
            type="button"
            onClick={openEditProfile}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] flex items-center justify-center shrink-0">
                <Edit3 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Edit Profile</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Update your picture, full name, email, and mobile number.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={openChangePassword}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FDF8E7] text-[#A87A14] flex items-center justify-center shrink-0">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Change Password</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Update your account password securely.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal("notifications")}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#E7F4F1] text-[#1D6857] flex items-center justify-center shrink-0">
                <Bell className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Notification Settings</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  {browserNotifsEnabled ? "Browser alerts on" : "In-app alerts only"} · Customize reminder categories.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("library")}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] flex items-center justify-center shrink-0">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Plant Library</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Browse indoor, outdoor, flowering, medicinal, vegetable, and succulent guides.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <PWAInstallButton variant="row" />

          <button
            type="button"
            onClick={() => onNavigate("code-export")}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EDF2EE] text-[#1B4D3E] flex items-center justify-center shrink-0">
                <Code2 className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Export Code & Expo Kit</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Download source code files, DB schemas, and Expo mobile setup guide.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenAdminPortal}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#0E2920] text-[#9ACBA8] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Administrator Portal</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Separate admin login for managing users, plants, categories, and reports.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal("privacy")}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#F5F2F8] text-[#5B4D7A] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">Privacy Policy</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  How your photos, account details, and care records are handled.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal("about")}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F9FCF9] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EEF4EC] text-[#2F6A44] flex items-center justify-center shrink-0">
                <Info className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14261C]">About App</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  PLANT CARE · Grow Healthy Plants, Naturally.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#6B8275] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#FDF3F6] transition-colors cursor-pointer min-h-[68px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FDF3F6] text-[#C24E70] flex items-center justify-center shrink-0">
                <LogOut className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#C24E70]">Logout</p>
                <p className="text-xs text-[#4D6657] mt-0.5">
                  Sign out of your current session on this device.
                </p>
              </div>
            </div>
            <ChevronRight className="w-4.5 h-4.5 text-[#C24E70] shrink-0" />
          </button>
        </div>
      </section>

      {/* Edit Profile Modal */}
      {modal === "edit-profile" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Profile"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-[#EAF2EC] px-6 py-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close edit profile"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-6 space-y-5" noValidate>
              <div className="flex flex-wrap items-center gap-4">
                {renderAvatar(avatarUrl, fullName || user.fullName, "w-20 h-20 text-3xl")}
                <div className="flex-1 min-w-[200px] space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-xs font-semibold hover:bg-[#DCEAE0] cursor-pointer min-h-[36px]">
                      <Camera className="w-3.5 h-3.5" />
                      Upload Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="sr-only"
                      />
                    </label>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl(undefined)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#F2D0DA] text-[#C24E70] text-xs font-medium hover:bg-[#FDF3F6] cursor-pointer min-h-[36px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_PRESETS.slice(0, 4).map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setAvatarUrl(preset.url)}
                        aria-label={`Use ${preset.label} as profile picture`}
                        className={`w-8 h-8 rounded-lg overflow-hidden border-2 cursor-pointer transition-colors ${
                          avatarUrl === preset.url ? "border-[#1B4D3E]" : "border-transparent"
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                  {profileErrors.avatar && (
                    <p className="text-xs text-[#C24E70]">{profileErrors.avatar}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-[#14261C] mb-1">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {profileErrors.fullName && (
                  <p className="mt-1 text-xs text-[#C24E70]">{profileErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-[#14261C] mb-1">
                  Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {profileErrors.email && (
                  <p className="mt-1 text-xs text-[#C24E70]">{profileErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-mobile" className="block text-sm font-medium text-[#14261C] mb-1">
                  Mobile Number
                </label>
                <input
                  id="profile-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
                {profileErrors.mobile && (
                  <p className="mt-1 text-xs text-[#C24E70]">{profileErrors.mobile}</p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium text-[#14261C] hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {modal === "change-password" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Change Password"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">Change Password</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close change password"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="cp-current" className="block text-sm font-medium text-[#14261C] mb-1">
                  Current Password
                </label>
                <input
                  id="cp-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
              </div>
              <div>
                <label htmlFor="cp-new" className="block text-sm font-medium text-[#14261C] mb-1">
                  New Password
                </label>
                <input
                  id="cp-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
              </div>
              <div>
                <label htmlFor="cp-confirm" className="block text-sm font-medium text-[#14261C] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="cp-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                />
              </div>
              {passwordError && (
                <p className="text-xs text-[#C24E70] font-medium" role="alert">
                  {passwordError}
                </p>
              )}
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE7DF] text-sm font-medium text-[#14261C] hover:bg-[#EAF2EC] cursor-pointer min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordBusy}
                  className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] disabled:opacity-60 cursor-pointer min-h-[44px]"
                >
                  {passwordBusy ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification Settings Modal */}
      {modal === "notifications" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Notification Settings"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">
                Notification Settings
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close notification settings"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-[#EAF2EC]">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#14261C]">Device / Browser Alerts</p>
                  <p className="text-xs text-[#4D6657]">
                    Show system notifications when reminders are due.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={browserNotifsEnabled}
                  aria-label="Toggle device browser alerts"
                  onClick={onToggleBrowserNotifs}
                  className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                    browserNotifsEnabled ? "bg-[#1B4D3E]" : "bg-[#DCE7DF]"
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      browserNotifsEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {(
                [
                  {
                    key: "watering",
                    label: "Watering Reminders",
                    desc: "Alerts for due and overdue watering tasks.",
                  },
                  {
                    key: "fertilization",
                    label: "Fertilization Reminders",
                    desc: "Upcoming feeding schedules and dosage prompts.",
                  },
                  {
                    key: "disease",
                    label: "Disease Detection Updates",
                    desc: "Notifications when leaf scans complete.",
                  },
                  {
                    key: "maintenance",
                    label: "Plant Maintenance Tips",
                    desc: "Seasonal care, pruning, and sunlight guidance.",
                  },
                ] as const
              ).map((item) => (
                <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#14261C]">{item.label}</p>
                    <p className="text-xs text-[#4D6657]">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifPrefs[item.key]}
                    aria-label={`Toggle ${item.label}`}
                    onClick={() => togglePref(item.key)}
                    className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                      notifPrefs[item.key] ? "bg-[#1B4D3E]" : "bg-[#DCE7DF]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        notifPrefs[item.key] ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {modal === "privacy" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Privacy Policy"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#14261C]">Privacy Policy</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close privacy policy"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm text-[#355444] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#14261C]">Local Device Storage</h3>
                <p className="mt-1">
                  Your account profile, plant collection, watering schedules, fertilization logs, and notification preferences are stored locally in your browser. Passwords are stored as SHA-256 hashes rather than plain text.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#14261C]">Leaf Photos & Disease Detection</h3>
                <p className="mt-1">
                  When you run a disease scan, the selected leaf photograph is sent to our server strictly to analyze plant health and return care recommendations. Scans are not retained on the server.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#14261C]">Your Control & Exports</h3>
                <p className="mt-1">
                  You can edit or delete any plant, scan result, or notification at any time, and export your full care data as portable JSON, TypeScript, HTML, Arduino, or calendar files.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About App Modal */}
      {modal === "about" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="About App"
        >
          <div className="bg-white border border-[#DCE7DF] rounded-3xl w-full max-w-md p-6 text-center">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close about app"
                className="p-2 rounded-xl text-[#4D6657] hover:bg-[#EAF2EC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col items-center">
              <BrandLogo size="lg" showWordmark={false} />
              <h2 className="mt-4 font-display text-2xl font-semibold text-[#1B4D3E]">
                PLANT CARE
              </h2>
              <p className="mt-1 text-sm font-medium text-[#4D6657]">
                Grow Healthy Plants, Naturally.
              </p>
              <p className="mt-2 text-xs text-[#6B8275] tabular-nums">Release 1.0</p>
              <p className="mt-4 text-sm text-[#355444] leading-relaxed">
                A botanical companion for tracking houseplants, planning watering and fertilization routines, checking leaf health with vision analysis, exploring plant care guides, and exporting downloadable code files.
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="w-full px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] cursor-pointer min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
