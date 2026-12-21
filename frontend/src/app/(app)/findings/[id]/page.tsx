"use client";

import React from "react";
import { SeverityBadge, FrameworkBadge } from "@/components/ui/Badges";
import { ArrowLeft, BookOpen, AlertCircle, FileText, Wrench, ShieldAlert, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useFinding, useUpdateFindingStatus } from "@/queries/findings";
import { toast } from "sonner";

export default function FindingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = React.use(params);
  const { data: finding, isLoading, isError } = useFinding(id);
  const updateStatus = useUpdateFindingStatus();

  if (isLoading) {
    return (
      <div className="p-12 flex items-center justify-center min-h-[50vh] text-slate-500 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span>Loading finding details...</span>
      </div>
    );
  }

  if (isError || !finding) {
    return (
      <div className="p-12 max-w-xl mx-auto text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-xl font-semibold text-slate-900">Finding Not Found</h2>
        <p className="text-sm text-slate-500">This finding may belong to another workspace or does not exist.</p>
        <Link href="/findings" className="inline-flex items-center text-sm font-medium text-blue-600 hover:underline">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Findings
        </Link>
      </div>
    );
  }

  const handleStatusUpdate = (nextStatus: "Open" | "In Progress" | "Resolved") => {
    updateStatus.mutate(
      { id: finding.id, status: nextStatus },
      {
        onSuccess: () => toast.success(`Marked finding as ${nextStatus}.`),
        onError: () => toast.error("Could not update finding status."),
      }
    );
  };

  return (
    <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-start gap-4">
          <Link href={`/audits/${finding.auditId}`} className="p-2 -ml-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors" aria-label="Back to audit">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap mb-2">
              <SeverityBadge level={finding.severity} />
              <FrameworkBadge name={finding.act} />
              <span className="text-xs font-mono text-slate-400">#{finding.id.slice(0, 8)}</span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-900">{finding.requirement}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          {finding.status !== "In Progress" && finding.status !== "Resolved" && (
            <button
              onClick={() => handleStatusUpdate("In Progress")}
              disabled={updateStatus.isPending}
              className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-60"
            >
              Mark In Progress
            </button>
          )}
          {finding.status !== "Resolved" && (
            <button
              onClick={() => handleStatusUpdate("Resolved")}
              disabled={updateStatus.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark Resolved
            </button>
          )}
          {finding.status === "Resolved" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4" /> Resolved
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Regulatory Mapping & Why Flagged */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-6 space-y-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              What {finding.act} States
            </h2>
            <p className="text-sm text-slate-800 leading-relaxed">{finding.legalProvision}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-600" />
              Why This Was Flagged
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{finding.description}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              Extracted Policy Evidence
            </h2>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-800 whitespace-pre-wrap">
              &ldquo;{finding.evidence}&rdquo;
            </div>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-6 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-blue-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-blue-600" />
              Recommended Remediation
            </h2>
            <p className="text-sm text-slate-800 leading-relaxed">{finding.recommendation}</p>
          </div>
        </div>

        {/* Right: Metadata */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Regulatory Mapping
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Act / Provision</span>
                <span className="font-semibold text-slate-900">{finding.act}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Framework</span>
                <span className="font-medium text-slate-900">{finding.framework}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Requirement</span>
                <span className="font-medium text-slate-900 text-right">{finding.requirement}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">AI Confidence</span>
                <span className="font-semibold text-slate-900">{finding.confidence}%</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Status</span>
                <span className="font-medium text-slate-900">{finding.status}</span>
              </div>
            </div>
            <div className="pt-2">
              <Link
                href={`/audits/${finding.auditId}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
              >
                <ShieldAlert className="w-4 h-4" /> View Full Audit Report
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
