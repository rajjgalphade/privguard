"use client";

import React, { useState } from "react";
import { Download, FileText, PieChart, ShieldAlert, CheckCircle2, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useAudits } from "@/queries/audits";
import { useFindings } from "@/queries/findings";
import { findingsApi } from "@/api/findings";
import { Audit } from "@/api/types";
import { downloadAuditReportPdf, downloadSummaryReportPdf } from "@/lib/pdfExport";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";

export default function ReportsPage() {
  const { data: audits, isLoading: isLoadingAudits } = useAudits();
  const { data: findings, isLoading: isLoadingFindings } = useFindings();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isExportingSummary, setIsExportingSummary] = useState(false);

  const isLoading = isLoadingAudits || isLoadingFindings;

  const completedAudits = audits?.filter((a) => a.status === "completed") || [];
  const scoredCompletedAudits = completedAudits.filter((a) => a.score != null);
  const averageScore =
    scoredCompletedAudits.length > 0
      ? Math.round(scoredCompletedAudits.reduce((acc, a) => acc + (a.score || 0), 0) / scoredCompletedAudits.length)
      : 0;

  const totalFindings = findings?.length || 0;
  const criticalFindings = findings?.filter((f) => f.severity === "Critical").length || 0;

  const handleExportSummary = async () => {
    setIsExportingSummary(true);
    try {
      let workspaceName = "PrivGuard Operations";
      try {
        const raw = localStorage.getItem("privguard_user");
        if (raw) workspaceName = JSON.parse(raw).organization_name || workspaceName;
      } catch {}
      await downloadSummaryReportPdf(audits || [], findings || [], workspaceName);
      toast.success("Executive summary PDF downloaded.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate summary PDF.");
    } finally {
      setIsExportingSummary(false);
    }
  };

  const handleDownloadAuditPdf = async (audit: Audit) => {
    setDownloadingId(audit.id);
    try {
      const auditFindings = await findingsApi.getFindings(audit.id);
      await downloadAuditReportPdf(audit, auditFindings);
      toast.success("Audit PDF downloaded.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate audit PDF.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="08 · Executive Reports"
        title="Executive Reports"
        description="Generate and download audit-ready GDPR and DPDPA 2023 PDF summaries."
        action={
          <button
            type="button"
            onClick={handleExportSummary}
            disabled={isLoading || isExportingSummary}
            className="inline-flex items-center px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-500 transition-colors shadow-xs whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isExportingSummary ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
            Export Summary PDF
          </button>
        }
      />

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
          <p className="animate-pulse font-medium">Aggregating report data...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard title="Total Audits" value={completedAudits.length.toString()} icon={FileText} color="text-blue-600" bg="bg-blue-50" />
            <MetricCard title="Avg Compliance Score" value={`${averageScore}/100`} icon={PieChart} color="text-emerald-600" bg="bg-emerald-50" />
            <MetricCard title="Total Violations" value={totalFindings.toString()} icon={ShieldAlert} color="text-amber-600" bg="bg-amber-50" />
            <MetricCard title="Critical Risks" value={criticalFindings.toString()} icon={CheckCircle2} color="text-rose-600" bg="bg-rose-50" />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-lg font-medium text-slate-900">Historical Audit Ledger</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-medium">Audit Target</th>
                    <th className="px-6 py-4 font-medium">Date Completed</th>
                    <th className="px-6 py-4 font-medium">Overall Score</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {completedAudits.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                        No completed audits available for reporting.
                      </td>
                    </tr>
                  ) : (
                    completedAudits.map((audit) => (
                      <tr key={audit.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-900 max-w-xs truncate" title={audit.target}>
                          {audit.target}
                        </td>
                        <td className="px-6 py-4 text-slate-500">
                          {new Date(audit.completedAt || audit.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          {audit.score != null ? (
                            <span
                              className={`font-semibold ${
                                audit.score >= 80
                                  ? "text-emerald-600"
                                  : audit.score >= 60
                                  ? "text-amber-600"
                                  : "text-rose-600"
                              }`}
                            >
                              {audit.score}/100
                            </span>
                          ) : (
                            <span className="text-slate-400 font-medium">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-4">
                            <Link
                              href={`/audits/${audit.id}`}
                              className="inline-flex items-center text-slate-600 hover:text-slate-900 font-medium transition-colors"
                            >
                              <ExternalLink className="w-4 h-4 mr-1.5" /> View
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDownloadAuditPdf(audit)}
                              disabled={downloadingId === audit.id}
                              className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium transition-colors disabled:opacity-60"
                            >
                              {downloadingId === audit.id ? (
                                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                              ) : (
                                <Download className="w-4 h-4 mr-1.5" />
                              )}
                              Download PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, color, bg }: { title: string; value: string; icon: any; color: string; bg: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
      </div>
    </div>
  );
}
