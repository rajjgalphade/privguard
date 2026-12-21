import React, { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, X, Scale, BookOpen, Wrench } from "lucide-react";
import { apiClient } from "@/api/client";
import { FrameworkBadge, SeverityBadge } from "@/components/ui/Badges";

export function DocumentFindingsModal({ documentId, onClose }: { documentId: string; onClose: () => void }) {
  const { data: findings, isLoading } = useQuery({
    queryKey: ["findings", documentId],
    queryFn: async () => {
      const { data } = await apiClient.get(`/findings?audit_id=${documentId}`);
      return data;
    },
    enabled: !!documentId,
  });

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-findings-title"
        className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h2 id="doc-findings-title" className="text-lg font-semibold text-slate-900">
            Document Compliance Findings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-500 hover:text-slate-800 p-1 rounded-md hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : !findings || findings.length === 0 ? (
            <div className="text-center text-slate-500 py-8">No findings discovered for this document yet.</div>
          ) : (
            <div className="space-y-4">
              {findings.map((f: any) => (
                <div key={f.id} className="border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <SeverityBadge level={f.severity} />
                    <FrameworkBadge name={f.type} />
                  </div>
                  {f.requirement && (
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Scale className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{f.requirement}</span>
                    </div>
                  )}
                  {f.legal_provision && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>What the Act States:</strong> {f.legal_provision}
                      </span>
                    </div>
                  )}
                  <p className="text-sm text-slate-800">{f.description}</p>
                  <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs font-mono text-slate-600">
                    &ldquo;{f.evidence}&rdquo;
                  </div>
                  {f.recommendation && (
                    <div className="bg-blue-50/70 p-3 rounded border border-blue-100 text-xs text-slate-700 flex items-start gap-2">
                      <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Fix:</strong> {f.recommendation}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
