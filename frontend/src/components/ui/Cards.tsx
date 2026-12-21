import React from "react";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

export function KPICard({
  title,
  value,
  trend,
  trendValue,
  accent = "border-l-blue-600",
}: {
  title: string;
  value: string | number;
  trend: "up" | "down" | "neutral";
  trendValue: string;
  accent?: string;
}) {
  return (
    <div className={`bg-white dark:bg-[#162032] rounded-xl border border-slate-200 dark:border-slate-700/80 border-l-4 ${accent} p-5 sm:p-6 shadow-xs transition-colors`}>
      <h3 className="font-mono text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-2">
        {title}
      </h3>
      <div className="flex items-end justify-between gap-2">
        <span className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{value}</span>
        <div
          className={`inline-flex items-center font-mono text-xs font-medium px-2 py-0.5 rounded border ${
            trend === "up"
              ? "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30"
              : trend === "down"
              ? "text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30"
              : "text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
          }`}
        >
          {trend === "up" && <ArrowUpRight className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
          {trend === "down" && <ArrowDownRight className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
          {trend === "neutral" && <Minus className="w-3.5 h-3.5 mr-1" aria-hidden="true" />}
          {trendValue}
        </div>
      </div>
    </div>
  );
}

export function ContentCard({
  children,
  title,
  eyebrow,
  action,
}: {
  children: React.ReactNode;
  title?: string;
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-[#162032] rounded-xl border border-slate-200 dark:border-slate-700/80 shadow-xs overflow-hidden flex flex-col h-full transition-colors">
      {(title || eyebrow || action) && (
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 bg-slate-50/90 dark:bg-[#1E293B]">
          <div className="min-w-0">
            {eyebrow && (
              <div className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold mb-0.5">
                {eyebrow}
              </div>
            )}
            {title && <h3 className="font-semibold text-slate-900 dark:text-white truncate">{title}</h3>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-6 flex-1">{children}</div>
    </div>
  );
}
