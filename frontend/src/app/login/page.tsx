"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Lock,
  Mail,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  X,
} from "lucide-react";
import { authApi } from "@/api/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

type AuthMode = "login" | "verify" | "forgot" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [legalModal, setLegalModal] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    try {
      const remembered = localStorage.getItem("privguard_remember_email");
      if (remembered) setEmail(remembered);
    } catch {}
  }, []);

  const checkCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setDevCodeHint(null);
    setIsLoading(true);
    try {
      await authApi.login(email, password, rememberMe);
      try {
        if (rememberMe) {
          localStorage.setItem("privguard_remember_email", email.trim());
        } else {
          localStorage.removeItem("privguard_remember_email");
        }
      } catch {}
      router.push("/dashboard");
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      if (detail === "EMAIL_NOT_VERIFIED") {
        setMode("verify");
        try {
          const res = await authApi.resendCode(email);
          setInfoMsg(res.message);
          if (res.dev_verification_code) setDevCodeHint(res.dev_verification_code);
        } catch {}
      } else {
        setError(typeof detail === "string" ? detail : "Invalid email or password.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await authApi.verifyEmail(email, otpCode);
      router.push("/dashboard");
    } catch (err: any) {
      const detail = err?.response?.data?.detail || "Invalid verification code.";
      setError(typeof detail === "string" ? detail : "Verification failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setDevCodeHint(null);
    setIsLoading(true);
    try {
      const res = await authApi.forgotPassword(email);
      setInfoMsg(res.message);
      if (res.dev_reset_code) setDevCodeHint(res.dev_reset_code);
      setMode("reset");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Unable to send reset code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    setIsLoading(true);
    try {
      const res = await authApi.resetPassword(email, otpCode, newPassword);
      setOtpCode("");
      setNewPassword("");
      setDevCodeHint(null);
      setInfoMsg(res.message);
      setMode("login");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Invalid or expired reset code.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">

      {/* Terms / Privacy Modal */}
      {legalModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setLegalModal(null)}>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {legalModal === "terms" ? "Terms of Service" : "Privacy & Security Policy"}
              </h3>
              <button onClick={() => setLegalModal(null)} aria-label="Close modal" className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {legalModal === "terms"
                ? "PrivGuard provides automated GDPR, DPDPA 2023, and dark-pattern compliance analysis to support privacy and legal workflows. Reports assist human review and do not constitute formal legal counsel."
                : "PrivGuard collects only your verified email address, workspace name, and submitted audit targets. Passwords are protected via one-way cryptographic hashing and audit workspaces remain strictly isolated per organization."}
            </p>
            <div className="flex items-center justify-between pt-2">
              <Link
                href={legalModal === "terms" ? "/terms" : "/privacy"}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Read full {legalModal === "terms" ? "Terms of Service" : "Privacy Policy"} &rarr;
              </Link>
              <button onClick={() => setLegalModal(null)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single-Page Top Navigation */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 w-fit">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/25">
            <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">PrivGuard</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to site
          </Link>
          <ThemeToggle className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs" />
        </div>
      </header>

      {/* Centered Single-Page Sign-In Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[440px] mx-auto space-y-5">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider px-3 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200 text-[11px] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              GDPR · DPDPA 2023 · Dark Patterns
            </span>
          </div>

          <div className="bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700/80 rounded-xl p-7 sm:p-9 shadow-sm space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {mode === "login" && "Welcome back"}
                {mode === "verify" && "Verify your email"}
                {mode === "forgot" && "Reset your password"}
                {mode === "reset" && "Set a new password"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {mode === "login" && "Sign in to your PrivGuard workspace"}
                {mode === "verify" && `Enter the 6-digit verification code for ${email}`}
                {mode === "forgot" && "Enter your verified email to receive a 6-digit reset code"}
                {mode === "reset" && `Enter the reset code for ${email} and choose a new password`}
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs space-y-1">
                <p className="font-medium">{infoMsg}</p>
                {devCodeHint && (
                  <p className="font-mono">
                    Verification code (local preview): <strong>{devCodeHint}</strong>
                  </p>
                )}
              </div>
            )}

            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setInfoMsg(null);
                        setDevCodeHint(null);
                        setMode("forgot");
                      }}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={checkCapsLock}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">Caps Lock is on</p>
                  )}
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400">Keep me signed in for 7 days</span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm shadow-sm shadow-blue-600/20 disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}

            {mode === "verify" && (
              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-otp" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm disabled:opacity-60"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify Email & Sign In"}
                </button>
                <button type="button" onClick={() => setMode("login")} className="w-full text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                  Back to Sign In
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label htmlFor="forgot-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Account Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm disabled:opacity-60"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Reset Code"}
                </button>
                <button type="button" onClick={() => setMode("login")} className="w-full text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                  Back to Sign In
                </button>
              </form>
            )}

            {mode === "reset" && (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-otp" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    6-Digit Reset Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="reset-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    New Password <span className="text-slate-400 font-normal">(min 8 chars)</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Choose a strong password"
                      className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm disabled:opacity-60"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update Password"}
                </button>
                <button type="button" onClick={() => setMode("login")} className="w-full text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                  Back to Sign In
                </button>
              </form>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
              New to PrivGuard?{" "}
              <Link href="/register" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                Create account
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Protected with encryption in transit and at rest.{" "}
            <button type="button" onClick={() => setLegalModal("terms")} className="underline hover:text-slate-700 dark:hover:text-slate-200">
              Terms
            </button>{" "}
            &middot;{" "}
            <button type="button" onClick={() => setLegalModal("privacy")} className="underline hover:text-slate-700 dark:hover:text-slate-200">
              Privacy Policy
            </button>
          </p>
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
        &copy; {new Date().getFullYear()} PrivGuard &middot; Privacy Governance
      </footer>
    </div>
  );
}
