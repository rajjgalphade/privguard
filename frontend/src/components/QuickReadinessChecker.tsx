"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  RotateCcw,
} from "lucide-react";

type AnswerValue = "yes" | "partial" | "no";

interface Question {
  id: string;
  domain: string;
  statute: string;
  prompt: string;
  guidance: string;
  remediation: string;
  penalty: string;
}

const QUESTIONS: Question[] = [
  {
    id: "consent",
    domain: "Consent Collection",
    statute: "DPDPA Sec. 6 · GDPR Art. 7",
    prompt: "Do you capture explicit, unbundled, affirmative opt-in consent before collecting personal data or setting non-essential trackers?",
    guidance: "Consent must be free, specific, informed, unconditional, and indicated by a clear affirmative action—never pre-ticked boxes or assumed browsing.",
    remediation: "Replace pre-checked or bundled consent toggles with granular opt-in checkboxes per processing purpose.",
    penalty: "Up to ₹50 Cr / GDPR Art. 83(5)",
  },
  {
    id: "notice",
    domain: "Itemized Notice",
    statute: "DPDPA Sec. 5 · Rule 3 · GDPR Art. 13",
    prompt: "Does your privacy notice clearly itemize exact personal data categories, specific purposes, and retention periods in plain language?",
    guidance: "Under DPDPA Section 5 & Rule 3, notices must stand independently from Terms of Service and detail each data category and purpose clearly.",
    remediation: "Publish a standalone, scannable notice listing exact data fields, lawful purposes, third-party disclosures, and retention timelines.",
    penalty: "Up to ₹50 Cr",
  },
  {
    id: "withdrawal",
    domain: "Withdrawal & UX Parity",
    statute: "DPDPA Sec. 6(4) · GDPR Art. 7(3)",
    prompt: "Can users withdraw consent or opt out in the same number of clicks as granting consent, without dark-pattern friction?",
    guidance: "Withdrawing consent must be as easy as giving it—requiring physical mail, support tickets, or hidden menus violates both DPDPA and GDPR.",
    remediation: "Add a direct one-click consent preference center accessible from your footer and account settings.",
    penalty: "Up to ₹50 Cr / Dark Patterns",
  },
  {
    id: "grievance",
    domain: "Grievance & DPO Contact",
    statute: "DPDPA Sec. 13 & Sec. 10 · GDPR Art. 37",
    prompt: "Do you publish a dedicated Grievance Redressal Officer / DPO email and response process directly in your privacy notice?",
    guidance: "Data Principals must have a clear, accessible point of contact to exercise rights and escalate complaints before approaching the Data Protection Board.",
    remediation: "Publish a named officer/desk email and SLA timeline inside the notice and wire it to an internal intake queue.",
    penalty: "Up to ₹50 Cr",
  },
  {
    id: "dsr",
    domain: "Access & Erasure Rights",
    statute: "DPDPA Sec. 11–12 · GDPR Art. 15–17",
    prompt: "Do you have a documented workflow to fulfill user requests for access, correction, and verifiable deletion across systems?",
    guidance: "Organizations must confirm what data is processed, correct inaccuracies, and erase personal data once the specified purpose is no longer served.",
    remediation: "Implement a tracked DSR workflow covering primary databases, backups, and third-party processors.",
    penalty: "Up to ₹50 Cr / GDPR Art. 83(5)",
  },
  {
    id: "breach",
    domain: "Breach Notification",
    statute: "DPDPA Sec. 8(6) · GDPR Art. 33",
    prompt: "Are incident playbooks ready to notify regulators and affected individuals within statutory deadlines (72h under GDPR / without delay under DPDPA)?",
    guidance: "DPDPA Section 8(6) carries the highest penalty tier for failing to maintain security safeguards and notify the Board and affected individuals.",
    remediation: "Establish an incident triage runbook with pre-approved notification templates for regulators and impacted users.",
    penalty: "Up to ₹250 Cr",
  },
];

const OPTIONS: { value: AnswerValue; label: string; hint: string; pts: number }[] = [
  { value: "yes", label: "Yes — Implemented & verified", hint: "Documented and live across web & policy surfaces", pts: 100 },
  { value: "partial", label: "Partially — In progress or inconsistent", hint: "Covered in policy text but missing UX or workflows", pts: 50 },
  { value: "no", label: "No — Missing or not yet assessed", hint: "Requires review and technical/policy remediation", pts: 0 },
];

export function QuickReadinessChecker() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [showReport, setShowReport] = useState(false);

  const current = QUESTIONS[step];
  const selected = answers[current.id];

  const selectOption = (value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [current.id]: value }));
  };

  const handleNext = () => {
    if (step < QUESTIONS.length - 1) {
      setStep((s) => s + 1);
    } else {
      setShowReport(true);
    }
  };

  const resetChecker = () => {
    setAnswers({});
    setStep(0);
    setShowReport(false);
  };

  const report = useMemo(() => {
    let total = 0;
    let compliant = 0;
    let warnings = 0;
    let critical = 0;
    const gaps: (Question & { status: "partial" | "no" })[] = [];

    for (const q of QUESTIONS) {
      const ans = answers[q.id] ?? "no";
      if (ans === "yes") {
        total += 100;
        compliant += 1;
      } else if (ans === "partial") {
        total += 50;
        warnings += 1;
        gaps.push({ ...q, status: "partial" });
      } else {
        critical += 1;
        gaps.push({ ...q, status: "no" });
      }
    }

    const score = Math.round(total / QUESTIONS.length);
    const tier =
      score >= 85
        ? { label: "Strong Readiness", tone: "text-emerald-700 dark:text-emerald-300", stroke: "#10b981", summary: "Core obligations are mostly covered. Run an automated URL/PDF audit to validate exact clause wording." }
        : score >= 50
        ? { label: "Partial Exposure", tone: "text-amber-700 dark:text-amber-300", stroke: "#f59e0b", summary: "Several statutory obligations need tightening before regulatory review or DPB/DPA scrutiny." }
        : { label: "High Compliance Risk", tone: "text-rose-700 dark:text-rose-300", stroke: "#ef4444", summary: "Critical DPDPA 2023 and GDPR gaps detected. Prioritize notice, consent parity, and breach readiness fixes." };

    return { score, compliant, warnings, critical, gaps, tier };
  }, [answers]);

  const progressPct = Math.round(((step + (selected ? 1 : 0)) / QUESTIONS.length) * 100);
  const ringCircumference = 2 * Math.PI * 44;
  const ringOffset = ringCircumference * (1 - report.score / 100);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] overflow-hidden shadow-xs">
      {/* Top Architectural Step Strip */}
      <div className="border-b border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-[#1E293B] px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-mono text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-block w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">
            {showReport ? "READINESS SUMMARY" : `CHECK 0${step + 1} OF 0${QUESTIONS.length}`}
          </span>
          <span className="text-slate-400 dark:text-slate-500">·</span>
          <span>{showReport ? "DPDPA 2023 + GDPR" : current.domain}</span>
        </div>

        <div className="flex items-center gap-1.5" aria-label="Checklist progress">
          {QUESTIONS.map((q, idx) => {
            const ans = answers[q.id];
            const isCurrent = !showReport && idx === step;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setShowReport(false);
                  setStep(idx);
                }}
                aria-label={`Jump to check ${idx + 1}: ${q.domain}`}
                className={`h-2 rounded-full transition-all ${
                  isCurrent
                    ? "w-7 bg-blue-600 dark:bg-blue-400"
                    : ans === "yes"
                    ? "w-3 bg-emerald-500"
                    : ans === "partial"
                    ? "w-3 bg-amber-500"
                    : ans === "no"
                    ? "w-3 bg-rose-500"
                    : "w-3 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Thin Progress Line */}
      {!showReport && (
        <div className="h-1 bg-slate-100 dark:bg-slate-800/80">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
            style={{ width: `${Math.max(16, progressPct)}%` }}
          />
        </div>
      )}

      {!showReport ? (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider px-2.5 py-1 rounded border border-blue-200 dark:border-blue-400/25 bg-blue-50/70 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300">
              {current.statute}
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
              {current.prompt}
            </h3>
            <div className="border-l-2 border-slate-300 dark:border-slate-700 pl-3.5 py-0.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {current.guidance}
            </div>
          </div>

          <div className="space-y-2.5" role="radiogroup" aria-label={current.domain}>
            {OPTIONS.map((opt) => {
              const active = selected === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectOption(opt.value)}
                  className={`w-full text-left p-4 rounded-lg border transition-all flex items-start gap-3.5 ${
                    active
                      ? "bg-blue-50/70 dark:bg-blue-500/15 border-blue-600 dark:border-blue-400 ring-1 ring-blue-600/20 dark:ring-blue-400/25"
                      : "bg-[#FAF9F5]/80 dark:bg-[#0F172A]/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      active
                        ? "border-blue-600 dark:border-blue-400 bg-blue-600 dark:bg-blue-400"
                        : "border-slate-400 dark:border-slate-600"
                    }`}
                    aria-hidden="true"
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-slate-950" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                      {opt.label}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {opt.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-2.5 py-2"
              >
                View Sample Score
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-500 transition-colors shadow-xs"
              >
                {step < QUESTIONS.length - 1 ? "Next Check" : "Generate Gap Report"}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-6 border-b border-slate-200 dark:border-white/10">
            <div className="md:col-span-4 flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke={report.tier.stroke}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white leading-none">{report.score}</span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">/ 100</span>
                </div>
              </div>
              <div>
                <div className={`text-sm font-bold ${report.tier.tone}`}>{report.tier.label}</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {report.tier.summary}
                </p>
              </div>
            </div>

            <div className="md:col-span-8 grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg border border-rose-200/90 dark:border-rose-500/25 bg-rose-50/60 dark:bg-rose-500/10">
                <div className="text-[11px] font-mono uppercase text-rose-700 dark:text-rose-300">Critical</div>
                <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-0.5">{report.critical}</div>
              </div>
              <div className="p-3.5 rounded-lg border border-amber-200/90 dark:border-amber-500/25 bg-amber-50/60 dark:bg-amber-500/10">
                <div className="text-[11px] font-mono uppercase text-amber-700 dark:text-amber-300">Warnings</div>
                <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-0.5">{report.warnings}</div>
              </div>
              <div className="p-3.5 rounded-lg border border-emerald-200/90 dark:border-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-500/10">
                <div className="text-[11px] font-mono uppercase text-emerald-700 dark:text-emerald-300">Compliant</div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">{report.compliant}</div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Flagged Statutory Gaps &amp; Action Plan
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {report.gaps.length} item{report.gaps.length === 1 ? "" : "s"} identified
              </span>
            </div>

            {report.gaps.length === 0 ? (
              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10 flex items-center gap-3 text-sm text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>All 6 self-check controls passed. Verify your live policy URL or PDF next inside the AI audit workspace.</span>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto sleek-scroll pr-1">
                {report.gaps.map((gap) => {
                  const isCrit = gap.status === "no";
                  return (
                    <div
                      key={gap.id}
                      className={`p-3.5 rounded-lg border border-l-4 space-y-1 ${
                        isCrit
                          ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-500/25 border-l-rose-500"
                          : "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-500/25 border-l-amber-500"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                          {isCrit ? (
                            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                          )}
                          <span>{gap.domain}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {gap.statute} · {gap.penalty}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-6">
                        <strong className="text-slate-800 dark:text-slate-200">Recommended Fix:</strong> {gap.remediation}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetChecker}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retake Assessment
            </button>

            <Link
              href="/audits/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-500 transition-colors shadow-xs"
            >
              Run Automated Website / PDF Audit
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
