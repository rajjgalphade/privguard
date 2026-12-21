"use client";

import React, { useMemo, useState } from "react";
import { FrameworkBadge } from "@/components/ui/Badges";
import { PageHeader } from "@/components/ui/PageHeader";
import { Filter, AlertCircle, Plus, Loader2, RefreshCw, Search } from "lucide-react";
import Link from "next/link";
import { useAudits } from "../../../queries/audits";

export default function AuditsPage() {
  const { data: audits, isLoading, isError, refetch, isFetching } = useAudits();
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredAudits = useMemo(() => {
    if (!audits) return [];
    return audits.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (searchQuery.trim() && !a.target.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [audits, statusFilter, searchQuery]);

  if (isLoading) {
    return (
      <div className="p-8 max-w-7xl mx-auto h-full flex flex-col space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-1/4"></div>
        <div className="h-64 bg-slate-100 rounded-xl border border-slate-200"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 max-w-7xl mx-auto h-full flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">Failed to load audits</h3>
          <button 
            onClick={() => refetch()} 
            disabled={isFetching}
            className="inline-flex items-center text-blue-600 hover:underline disabled:opacity-50"
          >
            {isFetching && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto h-full flex flex-col space-y-6">
      <PageHeader
        eyebrow="02 · Audit Ledger"
        title="Privacy & Compliance Audits"
        description="Review past website, PDF, and policy text scans mapped to GDPR and DPDPA 2023."
        action={
          <>
            <button 
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-xs disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
              className={`inline-flex items-center px-4 py-2 border rounded-lg text-sm font-medium transition-colors shadow-xs whitespace-nowrap shrink-0 ${
                showFilters || statusFilter !== "all"
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </button>
            <Link href="/audits/new" className="inline-flex items-center px-4 py-2 bg-blue-600 border border-transparent rounded-lg text-sm font-semibold text-white hover:bg-blue-500 transition-colors shadow-xs whitespace-nowrap shrink-0">
              <Plus className="w-4 h-4 mr-2" />
              New Audit
            </Link>
          </>
        }
      />

      {showFilters && (
        <div className="mb-6 p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search target URL or document..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by audit status"
            className="bg-white border border-slate-200 rounded-lg text-sm py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-6 py-3 font-medium">Target</th>
                <th className="px-6 py-3 font-medium">Frameworks</th>
                <th className="px-6 py-3 font-medium">Score</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredAudits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No audits found. <Link href="/audits/new" className="text-blue-600 hover:underline">Run your first audit here.</Link>
                  </td>
                </tr>
              ) : (
                filteredAudits.map((audit) => (
                  <tr key={audit.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate" title={audit.target}>{audit.target}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{new Date(audit.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1 flex-wrap">
                        {audit.frameworks.map((f) => (
                          <FrameworkBadge key={f} name={f} />
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700">
                      {audit.score != null ? (
                        <span className={audit.score >= 80 ? "text-emerald-600" : audit.score >= 60 ? "text-amber-600" : "text-rose-600"}>
                          {audit.score}%
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">Pending</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        audit.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        audit.status === 'processing' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        'bg-slate-100 text-slate-800 border-slate-200'
                      }`}>
                        {audit.status.charAt(0).toUpperCase() + audit.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/audits/${audit.id}`} className="text-blue-600 font-medium hover:underline">
                        View details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
