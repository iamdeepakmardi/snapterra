"use client";

import { useState, useEffect } from "react";
import {
  User as UserIcon,
  Mail,
  Shield,
  Lock,
  Key,
  Check,
  Loader2,
} from "lucide-react";
import { User } from "@/hooks/useUser";
import { authClient } from "@/lib/auth/client";
import { toast } from "sonner";

interface ProfileSectionProps {
  user: User | undefined;
}

interface LinkedAccount {
  id: string;
  providerId: string;
  accountId: string;
}

export function ProfileSection({ user }: ProfileSectionProps) {
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Form states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const fetchAccounts = async () => {
    try {
      const res = await authClient.listAccounts();
      if (res && res.data) {
        setAccounts(res.data);
      }
    } catch (err) {
      console.error("Error fetching accounts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    authClient
      .listAccounts()
      .then((res) => {
        if (active && res && res.data) {
          setAccounts(res.data);
        }
      })
      .catch((err) => {
        console.error("Error fetching accounts:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const hasPassword = accounts.some((acc) => acc.providerId === "credential");
  const isGoogleLinked = accounts.some((acc) => acc.providerId === "google");

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      setSubmitting(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      setSubmitting(false);
      return;
    }

    try {
      if (hasPassword) {
        // Change existing password
        const { error } = await authClient.changePassword({
          currentPassword,
          newPassword,
        });

        if (error) {
          toast.error(error.message || "Failed to change password.");
        } else {
          toast.success("Password changed successfully!");
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setShowPasswordForm(false);
        }
      } else {
        // Set password for the first time for OAuth user
        const { error } = await authClient.$fetch<{
          error?: { message?: string };
        }>("/set-password", {
          method: "POST",
          body: {
            newPassword,
          },
        });

        if (error) {
          toast.error(error.message || "Failed to set password.");
        } else {
          toast.success(
            "Password set successfully! You can now log in with email/password.",
          );
          setNewPassword("");
          setConfirmPassword("");
          setShowPasswordForm(false);
          // Refresh accounts list
          fetchAccounts();
        }
      }
    } catch (err: unknown) {
      console.error("Password update error:", err);
      const errorMsg =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <UserIcon size={18} className="text-[#f06548]" />
          <h2 className="text-xl font-bold text-black tracking-tight">
            Profile
          </h2>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm space-y-4 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-400">
              <UserIcon size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-black">
                {user?.email?.split("@")[0]}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Mail size={12} />
                {user?.email}
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-zinc-50 flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500 font-medium">Account Type</span>
              <span
                className={`font-bold ${user?.is_pro ? "text-[#f06548]" : "text-black"}`}
              >
                {user?.is_pro ? "Pro Member" : "Free User"}
              </span>
            </div>

            {loading ? (
              <div className="h-10 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-zinc-400" />
              </div>
            ) : isGoogleLinked ? (
              <div className="w-full mt-2 py-2.5 px-4 bg-zinc-50 border border-zinc-100 rounded-xl text-xs font-semibold text-zinc-500 flex items-center justify-center gap-2">
                <Check size={14} className="text-emerald-500" />
                <span>Google Account Linked</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await authClient.linkSocial({
                      provider: "google",
                      callbackURL: window.location.origin + "/settings",
                    });
                  } catch (err) {
                    console.error("Link social error:", err);
                    toast.error("Failed to link Google account.");
                  }
                }}
                className="w-full mt-2 py-2.5 px-4 bg-white border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-zinc-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Link Google Account</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Password & Security Card */}
      <div className="space-y-6 pt-2">
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-[#f06548]" />
          <h2 className="text-xl font-bold text-black tracking-tight">
            Security
          </h2>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm space-y-4 hover:shadow-md transition-shadow">
          {loading ? (
            <div className="py-6 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-400">
                  <Lock size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-black">
                    {hasPassword
                      ? "Password Authentication Enabled"
                      : "Third-Party Authentication Only"}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {hasPassword
                      ? "You can log in using either email/password or linked OAuth providers."
                      : "You are currently logging in via Google OAuth. Set up a password to log in with email/password."}
                  </p>
                </div>
              </div>

              {!showPasswordForm ? (
                <button
                  type="button"
                  onClick={() => setShowPasswordForm(true)}
                  className="w-full py-2.5 px-4 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  {hasPassword ? "Change Password" : "Set Up Password"}
                </button>
              ) : (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="space-y-4 pt-4 border-t border-zinc-50"
                >
                  {hasPassword && (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                        <input
                          type="password"
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all text-xs"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all text-xs"
                        placeholder="Min 6 characters"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all text-xs"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-2 px-4 bg-black text-white rounded-xl text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : hasPassword ? (
                        "Update Password"
                      ) : (
                        "Set Password"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordForm(false);
                        setCurrentPassword("");
                        setNewPassword("");
                        setConfirmPassword("");
                      }}
                      className="py-2 px-4 bg-white border border-zinc-200 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
