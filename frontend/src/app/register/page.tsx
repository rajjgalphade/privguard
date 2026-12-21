"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Building2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
  X,
} from "lucide-react";
import { authApi } from "@/api/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [step, setStep] = useState<"register" | "verify">("register");
  const [otpCode, setOtpCode] = useState("");
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [legalModal, setLegalModal] = useState<"terms" | "privacy" | null>(null);

  const passwordStrength = useMemo(() => {
    if (!password) return null;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { label: "Weak", color: "bg-rose-500", text: "text-rose-500", width: "33%" };
    if (score === 2) return { label: "Fair", color: "bg-amber-500", text: "text-amber-500", width: "66%" };
    return { label: "Strong", color: "bg-emerald-500", text: "text-emerald-500", width: "100%" };
  }, [password]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setIsLoading(true);
    try {
      const res = await authApi.register(email, password, organizationName);
      setVerifyMsg(
        res.email_sent === false && !res.dev_verification_code
          ? "Verification code generated, but email delivery failed on the mail server. Check your address or contact your administrator."
          : res.message
      );
      if (res.dev_verification_code) setDevCodeHint(res.dev_verification_code);
      setStep("verify");
    } catch (err: any) {
      const detail = err?.response?.data?.detail || "Registration failed. Please use a valid email address.";
      if (typeof detail === "string" && detail.toLowerCase().includes("awaiting email verification")) {
        try {
          const resend = await authApi.resendCode(email);
          setVerifyMsg(
            resend.email_sent === false && !resend.dev_verification_code
              ? "Account exists awaiting verification, but email delivery failed on the mail server. Check your address or contact your administrator."
              : resend.message
          );
          if (resend.dev_verification_code) setDevCodeHint(resend.dev_verification_code);
          setStep("verify");
          return;
        } catch {}
      }
      setError(typeof detail === "string" ? detail : "Unable to register.");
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

  const handleResend = async () => {
    setError(null);
    setIsResending(true);
    try {
      const res = await authApi.resendCode(email);
      setVerifyMsg(res.message);
      if (res.dev_verification_code) setDevCodeHint(res.dev_verification_code);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Could not resend code.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#FAF9F5] dark:bg-[#0F172A] bg-engineering-grid text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">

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

      {/* Centered Single-Page Registration Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[440px] mx-auto space-y-5">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider px-3 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#162032] text-slate-700 dark:text-slate-200 text-[11px] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Verified Workspace Onboarding
            </span>
          </div>

          <div className="bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700/80 rounded-xl p-7 sm:p-9 shadow-sm space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {step === "register" ? "Create your account" : "Verify your email"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {step === "register"
                  ? "Use a real work or personal email to create your workspace"
                  : `Enter the 6-digit verification code for ${email}`}
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {step === "verify" && verifyMsg && (
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs space-y-1">
                <p className="font-medium">{verifyMsg}</p>
                {devCodeHint && (
                  <p className="font-mono">
                    Verification code (local preview): <strong>{devCodeHint}</strong>
                  </p>
                )}
              </div>
            )}

            {step === "register" ? (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reg-org" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Company / Workspace Name
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reg-org"
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Your Company Name"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Verified Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reg-email"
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
                  <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Password <span className="text-slate-400 font-normal">(min 8 chars)</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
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
                  {passwordStrength && (
                    <div className="mt-2 space-y-1">
                      <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full ${passwordStrength.color} transition-all`} style={{ width: passwordStrength.width }} />
                      </div>
                      <p className={`text-[11px] font-medium ${passwordStrength.text}`}>
                        Password strength: {passwordStrength.label}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors text-sm shadow-sm shadow-blue-600/20 disabled:opacity-60 mt-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Sending verification code...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} className="space-y-5">
                <div>
                  <label htmlFor="reg-otp" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="reg-otp"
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
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Verifying...
                    </>
                  ) : (
                    "Verify & Enter Workspace"
                  )}
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isResending}
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline disabled:opacity-50"
                  >
                    {isResending ? "Resending..." : "Resend code"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("register")}
                    className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Change email
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
              Already have an account?{" "}
              <Link href="/login" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                Sign in
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Your workspace data and credentials are protected with encryption.{" "}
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
