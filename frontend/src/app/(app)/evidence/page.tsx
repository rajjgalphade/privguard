"use client";

import React, { useMemo, useState } from "react";
import { Search, Loader2, Link as LinkIcon, AlertCircle, ChevronDown, ChevronRight, Globe } from "lucide-react";
import { evidenceApi } from "@/api/evidence";
import { useQuery } from "@tanstack/react-query";
import { FrameworkBadge } from "@/components/ui/Badges";
import { PageHeader } from "@/components/ui/PageHeader";

export default function EvidencePage() {
  const { data: evidence, isLoading, isError } = useQuery({
    queryKey: ["evidence"],
    queryFn: evidenceApi.getEvidence,
  });

  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});

  const groupedEvidence = useMemo(() => {
    if (!evidence) return {};
    return evidence.reduce((acc: any, item) => {
      if (!acc[item.domain]) {
        acc[item.domain] = [];
      }
      acc[item.domain].push(item);
      return acc;
    }, {});
  }, [evidence]);

  const toggleDomain = (domain: string) => {
    setExpandedDomains(prev => ({
      ...prev,
      [domain]: !prev[domain]
    }));
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="06 · Clause Provenance"
        title="Policy Evidence"
        description="Extracted source clauses and disclosures grouped by audited target domain or document."
      />

      {isLoading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : isError ? (
        <div className="p-8 text-center text-rose-600 bg-rose-50 rounded-xl border border-rose-200">
          <AlertCircle className="w-8 h-8 mx-auto mb-2" />
          <p>Failed to load evidence</p>
        </div>
      ) : evidence?.length === 0 ? (
        <div className="text-center py-12 bg-white border border-slate-200 rounded-xl">
          <p className="text-slate-500">No evidence extracted yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.keys(groupedEvidence).map((domain) => (
            <div key={domain} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <button 
                onClick={() => toggleDomain(domain)}
                className="w-full px-6 py-4 flex items-center justify-between bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {expandedDomains[domain] ? <ChevronDown className="w-5 h-5 text-slate-400" /> : <ChevronRight className="w-5 h-5 text-slate-400" />}
                  <Globe className="w-5 h-5 text-blue-500" />
                  <span className="font-semibold text-slate-900">{domain.replace("https://", "")}</span>
                  <span className="bg-white border border-slate-200 text-slate-500 text-xs px-2 py-0.5 rounded-full">
                    {groupedEvidence[domain].length} snippets
                  </span>
                </div>
                {/^https?:\/\//i.test(domain) && (
                  <a href={domain} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-slate-400 hover:text-blue-600 transition-colors p-2 bg-white rounded shadow-sm border border-slate-200" title="Visit Source">
                    <LinkIcon className="w-4 h-4" />
                  </a>
                )}
              </button>
              
              {expandedDomains[domain] && (
                <div className="p-6 border-t border-slate-200 bg-white">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {groupedEvidence[domain].map((item: any) => (
                      <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                          <FrameworkBadge name={item.category} />
                        </div>
                        
                        <div className="flex-1 bg-slate-50 p-4 rounded-lg border border-slate-100 text-sm text-slate-700 font-mono mb-4 overflow-y-auto max-h-40">
                          "{item.excerpt}"
                        </div>
                        
                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-end text-xs text-slate-500">
                          <span className="bg-slate-100 px-2 py-1 rounded">Audit: {item.audit_id.substring(0, 8)}...</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
