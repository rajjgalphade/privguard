"use client";

import React, { useState } from "react";
import { Loader2, AlertCircle, ArrowRight, CheckCircle2, Clock, RotateCcw } from "lucide-react";
import { remediationApi } from "@/api/remediation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SeverityBadge } from "@/components/ui/Badges";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";

export default function RemediationPage() {
  const queryClient = useQueryClient();

  const { data: tasks, isLoading, isError } = useQuery({
    queryKey: ["remediation"],
    queryFn: remediationApi.getRemediations,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => remediationApi.updateRemediationStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["remediation"] });
      toast.success(`Task moved to ${variables.status.replace("_", " ")}.`);
    },
    onError: () => {
      toast.error("Failed to update remediation status.");
    },
  });

  const handleStatusChange = (id: string, newStatus: string) => {
    updateMutation.mutate({ id, status: newStatus });
  };

  const openTasks = tasks?.filter((t) => t.status === "open") || [];
  const inProgressTasks = tasks?.filter((t) => t.status === "in_progress") || [];
  const resolvedTasks = tasks?.filter((t) => t.status === "resolved") || [];

  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});

  const toggleTask = (id: string) => {
    setExpandedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const Column = ({ title, tasksList, icon: Icon, nextStatus, nextLabel }: any) => (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col h-[700px]">
      <div className="flex items-center gap-2 mb-4 px-2">
        <Icon className="w-5 h-5 text-slate-500" />
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <span className="ml-auto bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono text-xs py-0.5 px-2 rounded font-medium">
          {tasksList.length}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {tasksList.map((task: any) => (
          <div key={task.id} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:border-blue-300 transition-colors">
            <div className="flex justify-between items-start mb-2">
              <SeverityBadge level={task.priority} />
              <span className="text-xs text-slate-400 font-mono" title={task.target}>{task.target.replace("https://", "").substring(0, 20)}</span>
            </div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2">{task.title}</h4>
            <p className="text-xs text-slate-600 mb-2">{task.description}</p>
            
            {task.resolution_guide && (
              <div className="mb-4">
                <button onClick={() => toggleTask(task.id)} className="text-xs text-blue-600 hover:underline font-medium focus:outline-none">
                  {expandedTasks[task.id] ? "Hide Solution" : "View Solution"}
                </button>
                {expandedTasks[task.id] && (
                  <div className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded text-xs text-slate-700 whitespace-pre-wrap font-mono">
                    {task.resolution_guide}
                  </div>
                )}
              </div>
            )}
            
            <div className="flex justify-end border-t border-slate-100 pt-3">
              {nextStatus && (
                <button
                  type="button"
                  disabled={updateMutation.isPending}
                  onClick={() => handleStatusChange(task.id, nextStatus)}
                  className="flex items-center text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors disabled:opacity-50"
                >
                  {nextStatus === "open" && <RotateCcw className="w-3 h-3 mr-1" />}
                  {nextLabel}
                  {nextStatus !== "open" && <ArrowRight className="w-3 h-3 ml-1" />}
                </button>
              )}
            </div>
          </div>
        ))}
        {tasksList.length === 0 && (
          <div className="text-center py-8 text-sm text-slate-400">
            No tasks
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <PageHeader
        eyebrow="07 · Gap Closure"
        title="Remediation Workflows"
        description="Track and resolve GDPR, DPDPA 2023, and dark-pattern gaps across audited assets."
      />

      {isLoading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : isError ? (
        <div className="p-8 text-center text-rose-600 bg-rose-50 rounded-xl border border-rose-200">
          <AlertCircle className="w-8 h-8 mx-auto mb-2" />
          <p>Failed to load remediation tasks</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Column 
            title="Open" 
            tasksList={openTasks} 
            icon={AlertCircle} 
            nextStatus="in_progress" 
            nextLabel="Start Progress" 
          />
          <Column 
            title="In Progress" 
            tasksList={inProgressTasks} 
            icon={Clock} 
            nextStatus="resolved" 
            nextLabel="Mark Resolved" 
          />
          <Column 
            title="Resolved" 
            tasksList={resolvedTasks} 
            icon={CheckCircle2} 
            nextStatus="open" 
            nextLabel="Reopen" 
          />
        </div>
      )}
    </div>
  );
}
