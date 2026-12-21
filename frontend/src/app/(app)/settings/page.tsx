"use client";

import React, { useEffect, useState } from "react";
import { Settings, Save, Bell, Key, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { PageHeader } from "@/components/ui/PageHeader";

type SettingsForm = {
  workspaceName: string;
  contactEmail: string;
  notifyCompletion: boolean;
  notifyWeekly: boolean;
};

export default function SettingsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [showRotateConfirm, setShowRotateConfirm] = useState(false);
  const [apiKeyPreview, setApiKeyPreview] = useState("pk_live_*************************");
  
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<SettingsForm>({
    defaultValues: {
      workspaceName: "PrivGuard Operations",
      contactEmail: "",
      notifyCompletion: true,
      notifyWeekly: true
    }
  });

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem("privguard_user");
      const userObj = userRaw ? JSON.parse(userRaw) : null;
      setIsAdmin(userObj ? Boolean(userObj.is_admin) : false);
      const saved = localStorage.getItem("privguard_workspace_settings");
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed && parsed.workspaceName && parsed.workspaceName !== "Acme Technologies") {
        reset(parsed);
      } else if (userObj) {
        if (parsed?.workspaceName === "Acme Technologies") {
          localStorage.removeItem("privguard_workspace_settings");
        }
        reset({
          workspaceName: userObj.organization_name || "PrivGuard Operations",
          contactEmail: userObj.email || "",
          notifyCompletion: true,
          notifyWeekly: true,
        });
      }
      const savedKey = localStorage.getItem("privguard_api_key_preview");
      if (savedKey) setApiKeyPreview(savedKey);
    } catch {
      setIsAdmin(false);
    }
  }, [reset]);

  if (isAdmin === false) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-12 bg-white border border-slate-200 rounded-xl text-center space-y-3 shadow-sm">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-semibold text-slate-900">Administrator Access Required</h2>
        <p className="text-sm text-slate-500">Workspace administration settings are restricted to workspace administrators.</p>
      </div>
    );
  }

  const onSubmit = async (data: SettingsForm) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    localStorage.setItem("privguard_workspace_settings", JSON.stringify(data));
    window.dispatchEvent(new Event("privguard-settings-updated"));
    toast.success("Workspace settings updated successfully.");
  };

  const handleRotateKey = async () => {
    setIsRotating(true);
    await new Promise(resolve => setTimeout(resolve, 400));
    const suffix = Math.random().toString(36).substring(2, 8);
    const nextPreview = `pk_live_********************${suffix}`;
    setApiKeyPreview(nextPreview);
    localStorage.setItem("privguard_api_key_preview", nextPreview);
    setIsRotating(false);
    setShowRotateConfirm(false);
    toast.success("API Key rotated successfully.");
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 relative">
      {/* Rotate Key Confirmation Modal */}
      {showRotateConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 text-amber-600 mb-4">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-lg font-semibold text-slate-900">Rotate API Key?</h3>
            </div>
            <p className="text-slate-600 mb-6 text-sm">
              Are you sure you want to rotate the production API key? Any existing applications using the current key will immediately lose access.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowRotateConfirm(false)}
                disabled={isRotating}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg text-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleRotateKey}
                disabled={isRotating}
                className="flex items-center px-4 py-2 bg-rose-600 text-white font-medium hover:bg-rose-700 rounded-lg text-sm transition-colors disabled:opacity-70"
              >
                {isRotating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Rotate Key
              </button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        eyebrow="Admin · Governance Controls"
        title="Administration"
        description="Manage workspace configuration, notifications, and API credentials."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4 bg-slate-50 flex items-center">
          <Settings className="w-5 h-5 text-slate-500 mr-2" />
          <h2 className="font-semibold text-slate-900">Workspace Settings</h2>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Workspace Name</label>
              <input 
                type="text" 
                {...register("workspaceName", { required: true })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500 outline-none" 
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Contact Email</label>
              <input 
                type="email" 
                {...register("contactEmail", { required: true })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-blue-500 focus:border-blue-500 outline-none" 
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center">
              <Key className="w-4 h-4 text-slate-500 mr-2" /> API Keys
            </h3>
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-900">Production API Key</p>
                <p className="text-xs text-slate-500 font-mono mt-1">{apiKeyPreview}</p>
              </div>
              <button 
                type="button"
                onClick={() => setShowRotateConfirm(true)}
                className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded shadow-sm text-xs font-medium hover:bg-slate-50 transition-colors"
              >
                Rotate Key
              </button>
            </div>
          </div>
          
          <div className="border-t border-slate-200 pt-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center">
              <Bell className="w-4 h-4 text-slate-500 mr-2" /> Notifications
            </h3>
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                {...register("notifyCompletion")}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" 
              />
              <span className="text-sm text-slate-700">Email me when a new compliance audit completes</span>
            </label>
            <label className="flex items-center gap-3 mt-3 cursor-pointer">
              <input 
                type="checkbox" 
                {...register("notifyWeekly")}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" 
              />
              <span className="text-sm text-slate-700">Weekly executive summary reports</span>
            </label>
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end">
          <button 
            type="submit"
            disabled={isSubmitting}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-70"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
