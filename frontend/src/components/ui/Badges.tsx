import React from "react";
import { AlertCircle, AlertTriangle, Info, CheckCircle2 } from "lucide-react";

export type SeverityLevel = "Critical" | "High" | "Medium" | "Low" | "Compliant";

export function SeverityBadge({ level }: { level: SeverityLevel }) {
  const styles = {
    Critical: "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30",
    High: "bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-500/30",
    Medium: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30",
    Low: "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30",
    Compliant: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30",
  };

  const icons = {
    Critical: <AlertCircle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />,
    High: <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />,
    Medium: <AlertTriangle className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />,
    Low: <Info className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />,
    Compliant: <CheckCircle2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />,
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded font-mono text-[11px] font-medium border ${styles[level]}`}>
      {icons[level]}
      {level}
    </span>
  );
}

export function FrameworkBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded font-mono text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
      {name}
    </span>
  );
}
