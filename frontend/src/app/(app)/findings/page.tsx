"use client";

import React, { useState } from "react";
import { AlertCircle, Filter, Search, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useFindings } from "@/queries/findings";
import { useAudits } from "@/queries/audits";
import { SeverityBadge, FrameworkBadge } from "@/components/ui/Badges";
import { PageHeader } from "@/components/ui/PageHeader";

export default function FindingsPage() {
  const { data: findings, isLoading: isLoadingFindings } = useFindings();
  const { data: audits, isLoading: isLoadingAudits } = useAudits();

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [frameworkFilter, setFrameworkFilter] = useState("All");

  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const isLoading = isLoadingFindings || isLoadingAudits;

  // Build an audit lookup map for Target URLs
  const auditMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    if (audits) {
      audits.forEach(a => map[a.id] = a.target);
    }
    return map;
  }, [audits]);

  const filteredFindings = React.useMemo(() => {
    if (!findings) return [];
    const res = findings.filter(f => {
      if (severityFilter !== "All" && f.severity !== severityFilter) return false;
      if (frameworkFilter !== "All" && !f.framework.includes(frameworkFilter)) return false;
      if (search) {
        const query = search.toLowerCase();
        const url = auditMap[f.auditId]?.toLowerCase() || "";
        if (!f.title.toLowerCase().includes(query) && !url.includes(query)) {
          return false;
        }
      }
      return true;
    });
    return res;
  }, [findings, severityFilter, frameworkFilter, search, auditMap]);

  // Reset page to 1 when filters change
  React.useEffect(() => {
    setPage(1);
  }, [search, severityFilter, frameworkFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredFindings.length / itemsPerPage));
  const paginatedFindings = filteredFindings.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="05 · Regulatory Findings"
        title="Compliance Findings"
        description="Aggregate ledger of flagged GDPR Articles, DPDPA 2023 Sections, and dark-pattern risks."
      />

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center gap-4 justify-between">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search findings or domains..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select 
                value={severityFilter} 
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
                className="bg-white border border-slate-200 rounded-lg text-sm py-2 pl-3 pr-8 whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="All">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <select 
              value={frameworkFilter} 
              onChange={(e) => setFrameworkFilter(e.target.value)}
              aria-label="Filter by framework"
              className="bg-white border border-slate-200 rounded-lg text-sm py-2 pl-3 pr-8 whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Frameworks</option>
              <option value="GDPR">GDPR</option>
              <option value="DPDPA 2023">DPDPA 2023</option>
              <option value="Dark Patterns">Dark Patterns</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-medium">Finding Title</th>
                <th className="px-6 py-4 font-medium">Severity</th>
                <th className="px-6 py-4 font-medium">Framework</th>
                <th className="px-6 py-4 font-medium">Target URL</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading findings...
                  </td>
                </tr>
              ) : paginatedFindings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <AlertCircle className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    No findings match your criteria.
                  </td>
                </tr>
              ) : (
                paginatedFindings.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900 max-w-md truncate">
                      <Link href={`/findings/${f.id}`} className="hover:text-blue-600 transition-colors" title={f.title}>
                        {f.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4"><SeverityBadge level={f.severity} /></td>
                    <td className="px-6 py-4"><FrameworkBadge name={f.framework} /></td>
                    <td className="px-6 py-4 text-slate-500">
                      {auditMap[f.auditId] || "Unknown Source"}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${f.status === 'Resolved' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                        {f.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {filteredFindings.length > itemsPerPage && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Showing {(page - 1) * itemsPerPage + 1} to {Math.min(page * itemsPerPage, filteredFindings.length)} of {filteredFindings.length} findings
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
