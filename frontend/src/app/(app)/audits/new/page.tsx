"use client";

import React, { useEffect, useRef } from "react";
import { UploadCloud, Globe, FileType2, Settings2, Play } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { auditsApi } from "@/api/audits";
import { toast } from "sonner";
import { useForm, Controller } from "react-hook-form";
import { PageHeader } from "@/components/ui/PageHeader";

type AuditFormValues = {
  url: string;
  textTitle: string;
  textData: string;
  frameworks: string[];
  depth: string;
  captureScreenshots: boolean;
  detectTrackers: boolean;
  compareBehavior: boolean;
  remediation: boolean;
};

const AVAILABLE_FRAMEWORKS = [
  { id: "GDPR (EU)", label: "GDPR (EU)" },
  { id: "DPDP Act 2023 (India)", label: "DPDP Act 2023 (India)" },
  { id: "Dark Patterns Guidelines", label: "Dark Patterns Guidelines" },
  { id: "Cookie Compliance", label: "Cookie Compliance" },
  { id: "Consumer Protection", label: "Consumer Protection" },
];

export default function NewAuditPage() {
  const [auditType, setAuditType] = useState<"website" | "document" | "text">("website");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const { register, handleSubmit, control, setValue } = useForm<AuditFormValues>({
    defaultValues: {
      url: "",
      textTitle: "",
      textData: "",
      frameworks: ["GDPR (EU)", "DPDP Act 2023 (India)", "Dark Patterns Guidelines"],
      depth: "Standard (Recommended)",
      captureScreenshots: true,
      detectTrackers: true,
      compareBehavior: true,
      remediation: true,
    }
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlParam = params.get("url");
      if (urlParam) {
        setAuditType("website");
        setValue("url", urlParam);
      }
    }
  }, [setValue]);

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: AuditFormValues) => {
      if (auditType === "website") {
        return auditsApi.startUrlAudit(data.url.trim());
      }
      if (auditType === "document") {
        if (!selectedFile) throw new Error("Please select a policy file.");
        return auditsApi.startFileAudit(selectedFile);
      }
      return auditsApi.startTextAudit(data.textData.trim(), data.textTitle.trim() || "Pasted Privacy Policy");
    },
    onSuccess: (data) => {
      toast.success("Audit started successfully!");
      router.push(`/audits/${data.id}`);
    },
    onError: (error: any) => {
      console.error("Failed to start audit:", error);
      const msg = error?.response?.data?.detail || error?.message || "Failed to start audit. Please try again.";
      toast.error(typeof msg === "string" ? msg : "Failed to start audit. Please try again.");
    }
  });

  const onSubmit = (data: AuditFormValues) => {
    if (auditType === "document" && !selectedFile) {
      toast.error("Please select a PDF or TXT policy file to upload.");
      return;
    }
    if (auditType === "website" && !data.url.trim()) {
      toast.error("Please enter a valid website URL.");
      return;
    }
    if (auditType === "text" && data.textData.trim().length < 20) {
      toast.error("Please paste at least 20 characters of policy text.");
      return;
    }
    mutate(data);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <PageHeader
        eyebrow="New Privacy Assessment"
        title="Start a New Audit"
        description="Analyze a live website URL, uploaded policy document, or legal draft against GDPR, DPDPA 2023, and Dark Pattern standards."
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <button
            type="button"
            onClick={() => setAuditType("document")}
            className={`flex flex-col items-center justify-center p-8 rounded-xl border-2 transition-all ${
              auditType === "document"
                ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/15"
                : "border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            <div className={`p-4 rounded-full mb-4 ${auditType === "document" ? "bg-blue-100 dark:bg-blue-500/25 text-blue-600 dark:text-blue-300" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Upload Document</h3>
            <p className="text-sm text-slate-500 dark:text-slate-300 text-center">Drag & drop PDF, DOCX or TXT</p>
          </button>

          <button
            type="button"
            onClick={() => setAuditType("website")}
            className={`flex flex-col items-center justify-center p-8 rounded-xl border-2 transition-all ${
              auditType === "website"
                ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/15"
                : "border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            <div className={`p-4 rounded-full mb-4 ${auditType === "website" ? "bg-blue-100 dark:bg-blue-500/25 text-blue-600 dark:text-blue-300" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
              <Globe className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Scan Website</h3>
            <p className="text-sm text-slate-500 dark:text-slate-300 text-center">Enter website URL</p>
          </button>

          <button
            type="button"
            onClick={() => setAuditType("text")}
            className={`flex flex-col items-center justify-center p-8 rounded-xl border-2 transition-all ${
              auditType === "text"
                ? "border-blue-600 dark:border-blue-500 bg-blue-50/50 dark:bg-blue-500/15"
                : "border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#162032] hover:border-slate-300 dark:hover:border-slate-600"
            }`}
          >
            <div className={`p-4 rounded-full mb-4 ${auditType === "text" ? "bg-blue-100 dark:bg-blue-500/25 text-blue-600 dark:text-blue-300" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
              <FileType2 className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Paste Text</h3>
            <p className="text-sm text-slate-500 dark:text-slate-300 text-center">Paste Privacy Policy or legal text</p>
          </button>
        </div>

        <div className="mb-10 p-6 bg-white border border-slate-200 rounded-xl">
          {auditType === "website" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Website URL</label>
              <input 
                type="url" 
                placeholder="https://yourcompany.com" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all" 
                {...register("url")}
              />
            </div>
          )}
          {auditType === "document" && (
            <div 
              className="border-2 border-dashed border-slate-300 rounded-lg p-12 text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".pdf,.txt,.md"
              />
              <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-600 font-medium">{selectedFile ? selectedFile.name : "Click to upload or drag and drop"}</p>
              <p className="text-slate-400 text-sm mt-1">PDF, TXT, MD up to 10MB</p>
            </div>
          )}
          {auditType === "text" && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Policy / Document Title</label>
                <input
                  type="text"
                  placeholder="e.g. Privacy Policy 2026"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  {...register("textTitle")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Legal Text</label>
                <textarea 
                  rows={6} 
                  placeholder="Paste your privacy policy here..." 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  {...register("textData")}
                ></textarea>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-10">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4 border-b border-slate-200 pb-2">Select Frameworks</h3>
            <div className="space-y-3">
              <Controller
                name="frameworks"
                control={control}
                render={({ field }) => (
                  <>
                    {AVAILABLE_FRAMEWORKS.map(fw => (
                      <label key={fw.id} className="flex items-start cursor-pointer group">
                        <div className="flex items-center h-5">
                          <input 
                            type="checkbox" 
                            value={fw.id}
                            checked={field.value.includes(fw.id)}
                            onChange={(e) => {
                              const valueCopy = [...field.value];
                              if (e.target.checked) {
                                field.onChange([...valueCopy, fw.id]);
                              } else {
                                field.onChange(valueCopy.filter(v => v !== fw.id));
                              }
                            }}
                            className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-white"
                          />
                        </div>
                        <div className="ml-3 text-sm">
                          <span className="font-medium text-slate-700 group-hover:text-slate-900 transition-colors">{fw.label}</span>
                        </div>
                      </label>
                    ))}
                  </>
                )}
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4 border-b border-slate-200 pb-2 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-slate-400" /> Advanced Options
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Audit depth</label>
                <select {...register("depth")} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>Standard (Recommended)</option>
                  <option>Quick Scan</option>
                  <option>Deep Crawl (Max Depth: 5)</option>
                </select>
              </div>
              <div className="space-y-3 mt-4">
                <label className="flex items-start cursor-pointer group">
                  <div className="flex items-center h-5">
                    <input type="checkbox" {...register("captureScreenshots")} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-white" />
                  </div>
                  <div className="ml-3 text-sm"><span className="font-medium text-slate-700">Capture screenshots</span></div>
                </label>
                <label className="flex items-start cursor-pointer group">
                  <div className="flex items-center h-5">
                    <input type="checkbox" {...register("detectTrackers")} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-white" />
                  </div>
                  <div className="ml-3 text-sm"><span className="font-medium text-slate-700">Detect third-party trackers</span></div>
                </label>
                <label className="flex items-start cursor-pointer group">
                  <div className="flex items-center h-5">
                    <input type="checkbox" {...register("compareBehavior")} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-white" />
                  </div>
                  <div className="ml-3 text-sm"><span className="font-medium text-slate-700">Compare policy with website behavior</span></div>
                </label>
                <label className="flex items-start cursor-pointer group">
                  <div className="flex items-center h-5">
                    <input type="checkbox" {...register("remediation")} className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-white" />
                  </div>
                  <div className="ml-3 text-sm"><span className="font-medium text-slate-700">Generate remediation suggestions</span></div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-slate-200">
          <button 
            type="submit" 
            disabled={isPending}
            className="inline-flex items-center justify-center px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-70 shadow-sm"
          >
            {isPending ? (
              <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
            ) : (
              <>
                Start Audit <Play className="w-4 h-4 ml-2 fill-current" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
