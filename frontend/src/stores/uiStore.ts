import { create } from "zustand";

interface UIState {
  sidebarExpanded: boolean;
  setSidebarExpanded: (expanded: boolean) => void;
  
  // E.g. Global filters for findings
  globalFrameworkFilter: string | null;
  setGlobalFrameworkFilter: (framework: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarExpanded: true,
  setSidebarExpanded: (expanded) => set({ sidebarExpanded: expanded }),
  
  globalFrameworkFilter: null,
  setGlobalFrameworkFilter: (framework) => set({ globalFrameworkFilter: framework }),
}));
