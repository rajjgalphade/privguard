import { Loader2 } from "lucide-react";

export default function AppLoading() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
      <p className="text-sm font-medium animate-pulse">Loading...</p>
    </div>
  );
}
