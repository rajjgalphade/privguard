"use client";

import React from "react";
import { Globe, Plus, RefreshCw, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useAudits } from "@/queries/audits";
import { FrameworkBadge } from "@/components/ui/Badges";
import { PageHeader } from "@/components/ui/PageHeader";

export default function WebsitesPage() {
  const { data: audits, isLoading, isError, refetch } = useAudits();
  const websiteAudits = React.useMemo(
    () => (audits || []).filter((a) => a.targetType === "URL" || a.target.startsWith("http")),
    [audits]
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="03 · Domain Monitor"
        title="Websites"
        description="Manage and monitor statutory compliance across your scanned domains."
        action={
          <Link href="/audits/new" className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-500 transition-colors shadow-xs">
            <Plus className="w-4 h-4 mr-2" /> New Scan
          </Link>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <h2 className="text-lg font-medium text-slate-900">Tracked Domains</h2>
          <button onClick={() => refetch()} className="text-slate-500 hover:text-blue-600 transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Domain URL</th>
                <th className="px-6 py-4 font-medium">Last Scanned</th>
                <th className="px-6 py-4 font-medium">Compliance Score</th>
                <th className="px-6 py-4 font-medium">Frameworks</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500 animate-pulse">Loading domains...</td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-rose-500">
                    <div className="flex items-center justify-center gap-2">
                      <AlertCircle className="w-5 h-5" /> Failed to load data
                    </div>
                  </td>
                </tr>
              ) : websiteAudits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No websites have been scanned yet.</td>
                </tr>
              ) : (
                websiteAudits.map((audit) => {
                  const isGood = (audit.score || 0) >= 80;
                  const isOk = (audit.score || 0) >= 60 && (audit.score || 0) < 80;
                  
                  return (
                    <tr key={audit.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900 max-w-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="truncate" title={audit.target}>{audit.target}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(audit.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        {audit.status === "processing" ? (
                          <span className="text-slate-400 italic">Processing...</span>
                        ) : audit.score != null ? (
                          <div className="flex items-center gap-2">
                            <span className={`font-semibold ${isGood ? 'text-emerald-600' : isOk ? 'text-amber-600' : 'text-rose-600'}`}>
                              {audit.score}
                            </span>
                            <span className="text-slate-400">/100</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 font-medium">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {audit.frameworks.map((fw) => (
                            <FrameworkBadge key={fw} name={fw} />
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right space-x-3 whitespace-nowrap">
                        <Link href={`/audits/${audit.id}`} className="text-blue-600 font-medium hover:underline">
                          View
                        </Link>
                        <Link href={`/audits/new?url=${encodeURIComponent(audit.target)}`} className="text-slate-500 font-medium hover:text-slate-900 transition-colors">
                          Rescan
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
