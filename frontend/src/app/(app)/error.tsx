"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App boundary caught an error:", error);
  }, [error]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center min-h-[50vh] p-8 text-center">
      <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
        <AlertCircle className="w-8 h-8 text-rose-600" />
      </div>
      <h2 className="text-2xl font-semibold text-slate-900 mb-2">Something went wrong</h2>
      <p className="text-slate-500 mb-8 max-w-md">
        We encountered an unexpected error while loading this page. 
        Your data is safe, but we couldn't complete the requested action.
      </p>
      <button
        onClick={() => reset()}
        className="inline-flex items-center px-6 py-3 bg-slate-900 text-white rounded-lg font-medium hover:bg-slate-800 transition-colors shadow-sm"
      >
        <RefreshCw className="w-4 h-4 mr-2" />
        Try again
      </button>
    </div>
  );
}
