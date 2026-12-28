import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import {
  apiAdminBootstrap,
  apiAdminLogin,
  apiAdminStatus,
  type AdminIdentity,
  type AdminStatus,
} from "../utils/api";
import { BrandLogo } from "./BrandLogo";

interface AdminAuthScreenProps {
  onAuthenticated: (admin: AdminIdentity) => void;
  onBackToApp: () => void;
}

export function AdminAuthScreen({ onAuthenticated, onBackToApp }: AdminAuthScreenProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await apiAdminStatus();
        if (!active) return;
        setStatus(res);
        if (res.adminEmailHint) {
          setEmail(res.adminEmailHint);
        }
      } catch {
        if (!active) return;
        setError("Unable to reach the server. Please refresh and try again.");
      } finally {
        if (active) setLoadingStatus(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter an administrator email and password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiAdminBootstrap({
        email: email.trim(),
        password,
        confirmPassword,
      });
      onAuthenticated(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete administrator setup.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your administrator email and password.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiAdminLogin(email.trim(), password);
      onAuthenticated(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid administrator credentials.");
    } finally {
      setBusy(false);
    }
  };

  const requiresSetup = status?.requiresSetup === true;

  return (
    <div className="min-h-screen bg-[#0E2920] flex flex-col justify-center items-center px-6 py-10">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToApp}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#CFE6D8] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Plant Care App
        </button>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#1B4D3E]/20 shadow-xl">
          <div className="flex items-center justify-between gap-3 mb-6">
            <BrandLogo size="sm" />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B4D3E] bg-[#EAF2EC] px-3 py-1.5 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </span>
          </div>

          {loadingStatus ? (
            <div className="py-10 text-center text-sm text-[#4D6657]">
              Checking administrator portal status...
            </div>
          ) : requiresSetup ? (
            <>
              <h1 className="font-display text-2xl font-semibold text-[#14261C]">
                First-Run Admin Setup
              </h1>
              <p className="mt-1.5 text-sm text-[#4D6657] leading-relaxed">
                No administrator password is configured yet. Create your private administrator credentials to unlock management access. Once claimed, this setup locks permanently.
              </p>

              <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="admin-setup-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Administrator Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-setup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@plantcare.org"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-setup-pass" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Create Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-setup-pass"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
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
                </div>

                <div>
                  <label htmlFor="admin-setup-confirm" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Confirm Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-setup-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-[#C24E70] bg-[#FDF3F6] px-3.5 py-2.5 rounded-xl" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  {busy ? "Creating Admin Account..." : "Claim Admin Portal"}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-[#14261C]">
                Administrator Sign In
              </h1>
              <p className="mt-1.5 text-sm text-[#4D6657]">
                Restricted workspace. Standard user accounts cannot access administrator tools.
              </p>

              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="admin-login-email" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@plantcare.org"
                      autoComplete="username"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-login-password" className="block text-sm font-medium text-[#14261C] mb-1.5">
                    Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      autoComplete="current-password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-[#DCE7DF] bg-[#F9FCF9] text-sm text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B4D3E]/25"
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
                </div>

                {error && (
                  <p className="text-xs font-medium text-[#C24E70] bg-[#FDF3F6] px-3.5 py-2.5 rounded-xl" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-xl bg-[#1B4D3E] text-white font-medium text-sm hover:bg-[#143B2F] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  {busy ? "Verifying..." : "Sign In to Admin Panel"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
