"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Share2,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  Loader2,
  ChevronDown,
  Check,
  MessageCircle,
  Mail,
  Send,
  ShieldCheck,
  FileText,
  Wrench,
  Scale,
  BookOpen,
} from "lucide-react";
import { SeverityBadge, FrameworkBadge } from "@/components/ui/Badges";
import Link from "next/link";
import { useAudit } from "@/queries/audits";
import { useFindings } from "@/queries/findings";
import { downloadAuditReportPdf } from "@/lib/pdfExport";
import { toast } from "sonner";

export default function AuditResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const { data: audit, isLoading: isLoadingAudit, isError: isErrorAudit, refetch: refetchAudit, isFetching } = useAudit(resolvedParams.id);
  const isCompleted = audit?.status === "completed";
  const { data: findings, isLoading: isLoadingFindings, refetch: refetchFindings } = useFindings(resolvedParams.id, isCompleted);

  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [frameworkFilter, setFrameworkFilter] = useState<"ALL" | "GDPR" | "DPDPA 2023" | "Dark Patterns">("ALL");

  const contentRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShareOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleExportPdf = async () => {
    if (!audit) return;
    setIsExporting(true);
    try {
      await downloadAuditReportPdf(audit, findings || []);
      toast.success("Audit report PDF downloaded.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate audit PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefreshAll = async () => {
    await refetchAudit();
    if (audit?.status === "completed") {
      await refetchFindings();
    }
  };

  const filteredFindings = useMemo(() => {
    if (!findings) return [];
    if (frameworkFilter === "ALL") return findings;
    return findings.filter((f) => f.framework === frameworkFilter);
  }, [findings, frameworkFilter]);

  const frameworkCounts = useMemo(() => {
    const list = findings || [];
    return {
      ALL: list.length,
      GDPR: list.filter((f) => f.framework === "GDPR").length,
      "DPDPA 2023": list.filter((f) => f.framework === "DPDPA 2023").length,
      "Dark Patterns": list.filter((f) => f.framework === "Dark Patterns").length,
    };
  }, [findings]);

  if (isLoadingAudit) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-pulse">
        <div className="flex justify-between items-end pb-6 border-b border-slate-200">
          <div className="space-y-3 w-1/2">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-8 bg-slate-200 rounded w-3/4"></div>
            <div className="h-4 bg-slate-200 rounded w-1/2"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 h-64 bg-slate-200 rounded-xl"></div>
          <div className="lg:col-span-2 h-64 bg-slate-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (isErrorAudit || !audit) {
    return (
      <div className="p-8 max-w-7xl mx-auto h-full flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">Failed to load audit</h3>
          <button onClick={() => refetchAudit()} className="text-blue-600 hover:underline">Try again</button>
        </div>
      </div>
    );
  }

  if (audit.status === "failed") {
    return (
      <div className="p-8 max-w-7xl mx-auto h-full flex items-center justify-center min-h-[50vh]">
        <div className="text-center max-w-md bg-white border border-rose-200 p-8 rounded-xl shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-slate-900 mb-2">Audit Failed to Complete</h3>
          <p className="text-slate-500 mb-6">{audit.errorMessage || "An unexpected error occurred during processing."}</p>
          <div className="flex gap-4 justify-center">
            <Link href="/audits/new" className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              Start New Audit
            </Link>
            <button onClick={() => refetchAudit()} className="inline-flex items-center px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isProcessing = audit.status === "queued" || audit.status === "processing";

  if (isProcessing) {
    return (
      <div className="p-8 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[70vh] text-center space-y-6">
        <div className="w-20 h-20 relative">
          <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-slate-900 mb-2">Analyzing {audit.target}</h2>
          <p className="text-slate-500 max-w-md mx-auto">
            Our compliance engine is inspecting the target against GDPR, DPDPA 2023, and Dark Patterns. This page updates automatically.
          </p>
        </div>
        <div className="px-4 py-2 bg-blue-50 text-blue-700 font-medium rounded-lg inline-flex items-center text-sm">
          Status: {audit.status.charAt(0).toUpperCase() + audit.status.slice(1)}
        </div>
      </div>
    );
  }

  const criticalCount = findings?.filter((f) => f.severity === "Critical").length || 0;
  const score = audit.score ?? 0;
  const isGood = score >= 80;
  const isOk = score >= 60 && score < 80;

  const breakdownEntries = audit.breakdown
    ? Object.entries(audit.breakdown)
    : [
        ["GDPR", Math.max(0, 100 - frameworkCounts.GDPR * 20)],
        ["DPDPA 2023", Math.max(0, 100 - frameworkCounts["DPDPA 2023"] * 20)],
        ["Dark Patterns", Math.max(0, 100 - frameworkCounts["Dark Patterns"] * 25)],
      ];

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8" ref={contentRef}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 uppercase">
              {audit.targetType} Audit
            </span>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${audit.status === "completed" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"}`}>
              {audit.status.charAt(0).toUpperCase() + audit.status.slice(1)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight break-all">{audit.target}</h1>
          <p className="text-sm text-slate-500 mt-1">Started: {new Date(audit.createdAt).toLocaleString()}</p>
        </div>

        <div className="print:hidden flex items-center gap-3 relative shrink-0 flex-wrap" ref={shareRef}>
          <button
            type="button"
            onClick={() => setShareOpen(!shareOpen)}
            aria-expanded={shareOpen}
            className="inline-flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Share2 className="w-4 h-4 mr-2" /> Share <ChevronDown className="w-3 h-3 ml-1" />
          </button>
          {shareOpen && (
            <div className="absolute top-12 left-0 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-50 overflow-hidden text-sm">
              <button
                className="w-full flex items-center px-4 py-2 hover:bg-slate-50 text-slate-700"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check className="w-4 h-4 mr-2 text-green-500" /> : <Share2 className="w-4 h-4 mr-2 text-slate-400" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
              <a
                href={`https://api.whatsapp.com/send?text=Privacy Audit Report: ${encodeURIComponent(window.location.href)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center px-4 py-2 hover:bg-slate-50 text-slate-700"
              >
                <MessageCircle className="w-4 h-4 mr-2 text-green-500" /> WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=Privacy Audit Report`}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center px-4 py-2 hover:bg-slate-50 text-slate-700"
              >
                <Send className="w-4 h-4 mr-2 text-blue-500" /> Telegram
              </a>
              <a
                href={`mailto:?subject=Privacy Audit Report&body=Check out this privacy audit report: ${encodeURIComponent(window.location.href)}`}
                className="w-full flex items-center px-4 py-2 hover:bg-slate-50 text-slate-700"
              >
                <Mail className="w-4 h-4 mr-2 text-slate-400" /> Email
              </a>
            </div>
          )}

          <button
            onClick={handleRefreshAll}
            disabled={isFetching}
            className="inline-flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-60"
          >
            {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
            Export Report
          </button>
        </div>
      </div>

      {/* Critical Banner */}
      {criticalCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3 text-rose-800 font-medium">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>{criticalCount} critical issue{criticalCount > 1 ? "s" : ""} require immediate attention</span>
          </div>
          <Link href="/findings" className="inline-flex items-center text-sm font-medium text-rose-700 hover:text-rose-800 bg-white px-3 py-1.5 rounded-md border border-rose-200 shadow-sm transition-colors">
            View Critical Findings <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      )}

      {/* Overall Score & Framework Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center text-center shadow-sm">
          <div className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-4">Overall Score</div>
          <div className={`text-7xl font-bold tracking-tighter ${audit.score != null ? (isGood ? "text-emerald-500" : isOk ? "text-amber-500" : "text-rose-500") : "text-slate-400 text-5xl"}`}>
            {audit.score != null ? (
              <>
                {score}
                <span className="text-3xl text-slate-300">/100</span>
              </>
            ) : (
              "Pending"
            )}
          </div>
          <div className={`mt-4 px-4 py-1.5 text-sm font-bold rounded-full ${audit.score != null ? (isGood ? "bg-emerald-100 text-emerald-800" : isOk ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800") : "bg-slate-100 text-slate-600"}`}>
            {audit.score != null ? (isGood ? "Good Standing" : isOk ? "Needs Attention" : "High Risk") : "Processing"}
          </div>
          <p className="text-xs text-slate-500 mt-4">
            {frameworkCounts.ALL} compliance {frameworkCounts.ALL === 1 ? "issue" : "issues"} flagged across GDPR, DPDPA 2023 & Dark Patterns
          </p>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">Framework Breakdown</h3>
          <div className="space-y-6">
            {breakdownEntries.map(([label, val]) => {
              const barScore = Number(val) || 0;
              const barColor = barScore >= 80 ? "bg-emerald-500" : barScore >= 60 ? "bg-amber-500" : "bg-rose-500";
              return <BreakdownRow key={String(label)} label={String(label)} score={barScore} color={barColor} />;
            })}
          </div>
        </div>
      </div>

      {/* Detailed Act-by-Act Findings */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-1">
              Statutory Ledger
            </div>
            <h3 className="text-xl font-semibold text-slate-900">Flagged Regulatory Acts & Explanations</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Every flagged GDPR Article, DPDPA 2023 section, or Dark Pattern with why it was flagged and how to fix it.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap print:hidden">
            {(["ALL", "GDPR", "DPDPA 2023", "Dark Patterns"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFrameworkFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  frameworkFilter === tab
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tab === "ALL" ? "All Acts" : tab} ({frameworkCounts[tab]})
              </button>
            ))}
          </div>
        </div>

        {isLoadingFindings ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
            Loading flagged findings...
          </div>
        ) : filteredFindings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-slate-700 font-medium">No compliance violations flagged in this category.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFindings.map((f) => (
              <div
                key={f.id}
                className={`bg-white border border-slate-200 border-l-4 ${
                  f.severity === "Critical"
                    ? "border-l-rose-500"
                    : f.severity === "High"
                    ? "border-l-orange-500"
                    : f.severity === "Medium"
                    ? "border-l-amber-500"
                    : "border-l-blue-500"
                } rounded-xl p-6 shadow-xs hover:border-blue-300 transition-colors space-y-4`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <SeverityBadge level={f.severity} />
                    <FrameworkBadge name={f.act} />
                    <span className="text-xs font-medium text-slate-500">
                      Confidence: <strong className="text-slate-700">{f.confidence}%</strong>
                    </span>
                  </div>
                  <Link
                    href={`/findings/${f.id}`}
                    className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 print:hidden"
                  >
                    Inspect Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
                    <Scale className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>{f.requirement}</span>
                  </div>
                  <div className="mt-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-slate-900">What {f.act} States: </span>
                      {f.legalProvision}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">
                    <span className="font-semibold text-slate-900">Why it was flagged: </span>
                    {f.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      Quoted Evidence
                    </div>
                    <p className="text-xs font-mono text-slate-700 break-words">&ldquo;{f.evidence}&rdquo;</p>
                  </div>

                  <div className="bg-blue-50/70 border border-blue-100 rounded-lg p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1.5">
                      <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                      Recommended Fix
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{f.recommendation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BreakdownRow({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-sm font-semibold text-slate-900">{score}%</span>
      </div>
      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${score}%` }}></div>
      </div>
    </div>
  );
}
