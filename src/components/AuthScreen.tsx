import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import type { AppDataBundle, UserAccount } from "../types/plant";
import { MEDIA_ASSETS } from "../data/library";
import { validateLogin, validateRegistration, type ValidationErrors } from "../utils/plantLogic";
import { DEMO_CREDENTIALS } from "../utils/storage";
import { apiDemoLogin, apiForgotPassword, apiLogin, apiRegister } from "../utils/api";
import { BrandLogo } from "./BrandLogo";

interface AuthScreenProps {
  onAuthenticated: (user: UserAccount, remember: boolean, serverData?: AppDataBundle) => void;
  onOpenAdminPortal: () => void;
}

type AuthMode = "login" | "register" | "forgot";

export function AuthScreen({ onAuthenticated, onOpenAdminPortal }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resetFeedback = () => {
    setErrors({});
    setStatusMessage(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    const validation = validateLogin(email, password);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setBusy(true);
    try {
      const res = await apiLogin(email.trim(), password);
      onAuthenticated(res.user, remember, res.data);
    } catch (err) {
      setErrors({
        password: err instanceof Error ? err.message : "Could not sign in. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    const validation = validateRegistration({
      fullName,
      email,
      mobile,
      password,
      confirmPassword,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setBusy(true);
    try {
      const res = await apiRegister({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        password,
      });
      onAuthenticated(res.user, remember, res.data);
    } catch (err) {
      setErrors({
        email: err instanceof Error ? err.message : "Could not create account.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    resetFeedback();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrors({ email: "Enter the email address for your account." });
      return;
    }
    if (newPassword.length < 6) {
      setErrors({ newPassword: "New password must be at least 6 characters." });
      return;
    }
    setBusy(true);
    try {
      await apiForgotPassword(email.trim().toLowerCase(), newPassword);
      setPassword("");
      setNewPassword("");
      setStatusMessage("Password updated. You can now sign in with your new password.");
      setMode("login");
    } catch (err) {
      setErrors({
        email: err instanceof Error ? err.message : "Could not reset password.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDemoSignIn = async () => {
    resetFeedback();
    setBusy(true);
    try {
      const res = await apiDemoLogin();
      onAuthenticated(res.user, true, res.data);
    } catch (err) {
      setErrors({
        email: err instanceof Error ? err.message : "Demo garden is unavailable right now.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8F4] grid grid-cols-1 lg:grid-cols-2">
      {/* Botanical visual panel on desktop */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 bg-[#1B4D3E] text-white overflow-hidden">
        <img
          src={MEDIA_ASSETS.heroBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="relative z-10">
          <BrandLogo size="md" tone="light" />
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight text-balance">
            Grow Healthy Plants, Naturally.
          </h2>
          <p className="mt-4 text-base text-[#DCEBE2] leading-relaxed">
            Stay ahead of watering cycles, plan gentle organic feedings, analyze leaf photos for early signs of stress, and export your care records as code files.
          </p>
        </div>
        <div className="relative z-10 flex items-center gap-3 text-sm text-[#CBE0D3]">
          <span>Smart reminders</span>
          <span aria-hidden="true">·</span>
          <span>AI leaf scan</span>
          <span aria-hidden="true">·</span>
          <span>Code export</span>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center items-center px-6 py-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <BrandLogo size="md" />
          </div>

          <div className="bg-white border border-[#DCE7DF] rounded-3xl p-6 sm:p-8">
            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => {
                  resetFeedback();
                  setMode("login");
                }}
                className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#4D6657] hover:text-[#1B4D3E] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </button>
            )}

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14261C]">
              {mode === "login"
                ? "Welcome back"
                : mode === "register"
                  ? "Create account"
                  : "Reset password"}
            </h1>
            <p className="mt-1.5 text-sm text-[#4D6657]">
              {mode === "login"
                ? "Sign in to check your plants and today's care plan."
                : mode === "register"
                  ? "Start tracking watering, fertilizing, and leaf health."
                  : "Enter your account email and choose a new password."}
            </p>

            {statusMessage && (
              <div className="mt-4 p-3 rounded-xl bg-[#EAF2EC] text-[#1B4D3E] text-sm font-medium" role="status">
                {statusMessage}
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.email}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="block text-sm font-medium text-[#14261C]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        resetFeedback();
                        setMode("forgot");
                      }}
                      className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#6B8275] hover:text-[#1B4D3E] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.password}</p>}
                </div>

                <label className="flex items-center gap-2.5 text-sm text-[#4D6657] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1B4D3E]"
                  />
                  Remember my session on this device
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  {busy ? "Signing in..." : "Login"}
                </button>

                <div className="relative py-2">
                  <div className="border-t border-[#EAF2EC]" />
                  <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-xs text-[#6B8275]">
                    or explore instantly
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleDemoSignIn}
                  disabled={busy}
                  className="w-full py-3 rounded-xl border border-[#DCE7DF] bg-[#EAF2EC] text-[#1B4D3E] font-medium text-sm hover:bg-[#DCEAE0] transition-colors cursor-pointer min-h-[44px]"
                >
                  Continue with Demo Garden
                </button>
                <p className="text-center text-xs text-[#6B8275]">
                  Demo account: {DEMO_CREDENTIALS.email}
                </p>

                <p className="text-center text-sm text-[#4D6657] pt-2">
                  New to Plant Care?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setMode("register");
                    }}
                    className="font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </p>
              </form>
            )}

            {mode === "register" && (
              <form onSubmit={handleRegister} className="mt-6 space-y-3.5" noValidate>
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-medium text-[#14261C] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Maya Patel"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.fullName && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#14261C] mb-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="reg-mobile" className="block text-sm font-medium text-[#14261C] mb-1">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-mobile"
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+1 555 019 2834"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.mobile && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.mobile}</p>}
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-sm font-medium text-[#14261C] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#6B8275] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.password}</p>}
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#14261C] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.confirmPassword}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  {busy ? "Creating account..." : "Create Account"}
                </button>

                <p className="text-center text-sm text-[#4D6657] pt-1">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setMode("login");
                    }}
                    className="font-semibold text-[#1B4D3E] hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotPassword} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="forgot-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Account Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.email && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="forgot-newpass" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="forgot-newpass"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25 focus:border-[#1B4D3E]"
                    />
                  </div>
                  {errors.newPassword && <p className="mt-1 text-xs text-[#C24E70] font-medium">{errors.newPassword}</p>}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  {busy ? "Updating..." : "Update Password"}
                </button>
              </form>
            )}
          </div>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={onOpenAdminPortal}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#4D6657] hover:text-[#1B4D3E] px-3 py-2 rounded-xl hover:bg-[#EAF2EC] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Administrator Portal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
