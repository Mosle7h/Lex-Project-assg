import { create } from "zustand";

export interface WorkspaceState {
  openTabs: string[];
  activeTab: string | null;
  split: boolean;
  selectedConceptId: string | null;
  openTab: (id: string) => void;
  closeTab: (id: string) => void;
  setActive: (id: string) => void;
  toggleSplit: () => void;
  selectConcept: (conceptId: string | null) => void;
}

// type Set = (fn: (state: WorkspaceState) => WorkspaceState) => void;

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  openTabs: [],
  activeTab: null,
  split: false,
  selectedConceptId: null,
  openTab: (id: string) =>
    set((state) => ({
      ...state,
      openTabs: state.openTabs.includes(id)
        ? state.openTabs
        : [...state.openTabs, id],
      activeTab: id,
    })),
  closeTab: (id: string) =>
    set((state) => {
      const filtered = state.openTabs.filter((tab) => tab !== id);
      return {
        ...state,
        openTabs: filtered,
        activeTab:
          state.activeTab === id ? filtered[0] ?? null : state.activeTab,
      };
    }),
  setActive: (id: string) => set((state) => ({ ...state, activeTab: id })),
  toggleSplit: () => set((state) => ({ ...state, split: !state.split })),
  selectConcept: (conceptId: string | null) =>
    set((state) => ({ ...state, selectedConceptId: conceptId })),
}));
