"use client";

import React, { useEffect, useState } from "react";
import { KPICard, ContentCard } from "@/components/ui/Cards";
import { SeverityBadge, FrameworkBadge } from "@/components/ui/Badges";
import { PageHeader } from "@/components/ui/PageHeader";
import Link from "next/link";
import { ChevronRight, Loader2, AlertCircle, Plus } from "lucide-react";
import { useAudits } from "../../../queries/audits";
import { useFindings } from "../../../queries/findings";

export default function Dashboard() {
  const { data: audits, isLoading: isLoadingAudits, isError: isErrorAudits } = useAudits();
  const { data: findings, isLoading: isLoadingFindings, isError: isErrorFindings } = useFindings();
  const [workspaceName, setWorkspaceName] = useState("Workspace");

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem("privguard_user");
      if (userRaw) {
        const user = JSON.parse(userRaw);
        if (user.organization_name) {
          setWorkspaceName(user.organization_name);
          return;
        }
      }
      const saved = localStorage.getItem("privguard_workspace_settings");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.workspaceName) setWorkspaceName(parsed.workspaceName);
      }
    } catch {}
  }, []);

  if (isLoadingAudits || isLoadingFindings) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-pulse flex flex-col min-h-screen">
        <div className="h-8 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-32 bg-slate-100 rounded-xl border border-slate-200"></div>
          <div className="h-32 bg-slate-100 rounded-xl border border-slate-200"></div>
          <div className="h-32 bg-slate-100 rounded-xl border border-slate-200"></div>
          <div className="h-32 bg-slate-100 rounded-xl border border-slate-200"></div>
        </div>
        <div className="h-64 bg-slate-100 rounded-xl border border-slate-200 mt-6"></div>
      </div>
    );
  }

  if (isErrorAudits || isErrorFindings) {
    return (
      <div className="p-8 max-w-7xl mx-auto h-full flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">Failed to load dashboard data</h3>
          <p className="text-slate-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  const criticalCount = findings?.filter(f => f.severity === "Critical").length || 0;
  const highCount = findings?.filter(f => f.severity === "High").length || 0;
  const mediumCount = findings?.filter(f => f.severity === "Medium").length || 0;
  const lowCount = findings?.filter(f => f.severity === "Low").length || 0;

  const scoredAudits = audits?.filter((a) => a.status === "completed" && a.score != null) || [];
  const hasAudits = scoredAudits.length > 0;
  const complianceScore = hasAudits
    ? Math.round(scoredAudits.reduce((sum, a) => sum + (a.score || 0), 0) / scoredAudits.length)
    : 0;

  const gdprFindings = findings?.filter((f) => f.framework === "GDPR").length || 0;
  const dpdpaFindings = findings?.filter((f) => f.framework === "DPDPA 2023").length || 0;
  const darkFindings = findings?.filter((f) => f.framework === "Dark Patterns").length || 0;

  const gdprScore = hasAudits ? Math.max(20, 100 - Math.round((gdprFindings / scoredAudits.length) * 15)) : 0;
  const dpdpaScore = hasAudits ? Math.max(20, 100 - Math.round((dpdpaFindings / scoredAudits.length) * 15)) : 0;
  const darkScore = hasAudits ? Math.max(25, 100 - Math.round((darkFindings / scoredAudits.length) * 20)) : 0;

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="01 · Compliance Posture"
        title="Compliance Overview"
        description={`${workspaceName} — Regulatory readiness across scanned websites and policy documents.`}
        action={
          <Link
            href="/audits/new"
            className="inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-500 transition-colors shadow-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
            New Audit
          </Link>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard title="Overall Compliance" value={hasAudits ? `${complianceScore}%` : "—"} trend={hasAudits ? "up" : "neutral"} trendValue={hasAudits ? `${scoredAudits.length} audits` : "No audits"} accent="border-l-blue-600" />
        <KPICard title="Critical Findings" value={criticalCount.toString()} trend="neutral" trendValue="Active" accent="border-l-rose-500" />
        <KPICard title="High-Risk Findings" value={highCount.toString()} trend="neutral" trendValue="Active" accent="border-l-amber-500" />
        <KPICard title="Audits This Month" value={(audits?.length || 0).toString()} trend="up" trendValue="Total" accent="border-l-emerald-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compliance Overview */}
        <div className="lg:col-span-2">
          <ContentCard eyebrow="Framework Readiness" title="Statutory Coverage">
            <div className="space-y-6 mt-2">
              <ProgressRow label="GDPR" value={gdprScore} color="bg-emerald-500" />
              <ProgressRow label="DPDP Act 2023" value={dpdpaScore} color="bg-amber-500" />
              <ProgressRow label="Dark Patterns" value={darkScore} color="bg-orange-500" />
              <ProgressRow label="Policy Consistency" value={hasAudits ? complianceScore : 0} color="bg-blue-500" />
            </div>
          </ContentCard>
        </div>

        {/* Risk Distribution */}
        <div>
          <ContentCard eyebrow="Severity Matrix" title="Risk Distribution">
            <div className="flex flex-col space-y-4 mt-2">
              <div className="flex justify-between items-center">
                <SeverityBadge level="Critical" />
                <span className="font-semibold text-slate-700">{criticalCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <SeverityBadge level="High" />
                <span className="font-semibold text-slate-700">{highCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <SeverityBadge level="Medium" />
                <span className="font-semibold text-slate-700">{mediumCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <SeverityBadge level="Low" />
                <span className="font-semibold text-slate-700">{lowCount}</span>
              </div>
            </div>
          </ContentCard>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Audits */}
        <ContentCard 
          eyebrow="Audit Ledger"
          title="Recent Audits" 
          action={<Link href="/audits" className="font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline">View all →</Link>}
        >
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500 border-b border-slate-200 font-mono text-xs uppercase tracking-wider">
                <tr>
                  <th className="pb-3 pr-3 font-medium">Target</th>
                  <th className="pb-3 pr-3 font-medium">Frameworks</th>
                  <th className="pb-3 pr-3 font-medium">Score</th>
                  <th className="pb-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits?.slice(0, 5).map(audit => (
                  <tr key={audit.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-3 text-slate-900 font-medium truncate max-w-[160px]" title={audit.target}>
                      <Link href={`/audits/${audit.id}`} className="hover:text-blue-600 transition-colors">
                        {audit.target}
                      </Link>
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="flex gap-1 flex-wrap">
                        {audit.frameworks.slice(0, 2).map(f => <FrameworkBadge key={f} name={f} />)}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 font-semibold font-mono text-xs">
                      {audit.score != null ? (
                        <span className={audit.score >= 80 ? "text-emerald-600" : audit.score >= 60 ? "text-amber-600" : "text-rose-600"}>
                          {audit.score}%
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">N/A</span>
                      )}
                    </td>
                    <td className="py-3.5 text-right font-mono text-xs">
                      <span className={`font-medium ${audit.status === 'completed' ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {audit.status.charAt(0).toUpperCase() + audit.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!audits || audits.length === 0) && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">No audits found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </ContentCard>

        {/* Recent Findings */}
        <ContentCard 
          eyebrow="Statutory Alerts"
          title="Recent Findings"
          action={<Link href="/findings" className="font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline">View all →</Link>}
        >
          <div className="space-y-4">
            {findings?.slice(0, 4).map(finding => (
              <FindingSummaryCard 
                key={finding.id}
                severity={finding.severity} 
                title={finding.title} 
                framework={finding.framework}
                status={finding.status}
                id={finding.id}
              />
            ))}
            {(!findings || findings.length === 0) && (
               <div className="py-8 text-center text-slate-500">No findings found.</div>
            )}
          </div>
        </ContentCard>
      </div>
    </div>
  );
}

function ProgressRow({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-sm font-semibold text-slate-900">{value}%</span>
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${value}%` }}></div>
      </div>
    </div>
  );
}

function FindingSummaryCard({ severity, title, framework, status, id }: { severity: any, title: string, framework: string, status: string, id: string }) {
  const stripe =
    severity === "Critical"
      ? "border-l-rose-500"
      : severity === "High"
      ? "border-l-orange-500"
      : severity === "Medium"
      ? "border-l-amber-500"
      : "border-l-blue-500";
  return (
    <Link
      href={`/findings/${id}`}
      className={`flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 border-l-4 ${stripe} hover:border-blue-300 transition-colors bg-slate-50/70 group cursor-pointer`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="mt-0.5 shrink-0">
          <SeverityBadge level={severity} />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">{title}</h4>
          <div className="mt-1 flex items-center text-xs text-slate-500 gap-2 font-mono">
            <FrameworkBadge name={framework} />
            <span>·</span>
            <span>{status}</span>
          </div>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500 shrink-0" />
    </Link>
  );
}
