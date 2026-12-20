"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { defaultProfile, neutralConditions, PERSONAS } from "@/lib/demo/personas";
import { todayISO } from "@/lib/demo/clock";
import type { Persona } from "@/lib/types";
import type {
  AnalysisResult,
  BoardEntry,
  Conditions,
  DocVaultEntry,
  ExtractedListing,
  PersonaId,
  Profile,
  ProgramStatus,
} from "@/lib/types";

export type AnalysisRecord = {
  id: string;
  createdAt: string;
  listingId?: string;
  title: string;
  sourceKind: "sample" | "url" | "text";
  rawText: string;
  extracted: ExtractedListing;
  result: AnalysisResult;
};

export type NotificationItem = {
  id: string;
  kind: "listing" | "program" | "doc";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
};

type AppState = {
  hydrated: boolean;
  personaId: PersonaId;
  conditions: Conditions;
  profile: Profile;
  savedListings: string[];
  recentStations: string[];
  board: Record<string, BoardEntry>;
  checklists: Record<string, Record<string, boolean>>;
  vault: Record<string, DocVaultEntry>;
  analyses: AnalysisRecord[];
  notifications: NotificationItem[];
  lastVisitAt: string;
  setHydrated: (value: boolean) => void;
  applyPersona: (persona: Persona) => void;
  setPersonaId: (id: PersonaId) => void;
  setConditions: (patch: Partial<Conditions>) => void;
  setProfile: (patch: Partial<Profile>) => void;
  resetConditions: () => void;
  resetAll: () => void;
  toggleSavedListing: (listingId: string) => void;
  addRecentStation: (stationId: string) => void;
  setProgramStatus: (programId: string, status: ProgramStatus, reason?: string) => void;
  toggleDoc: (programId: string, docId: string) => void;
  setVaultEntry: (docId: string, entry: DocVaultEntry) => void;
  addAnalysis: (record: AnalysisRecord) => void;
  markNotificationsRead: () => void;
  syncNotifications: (items: NotificationItem[]) => void;
  markVisited: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      personaId: "persona-a",
      conditions: PERSONAS[0]?.conditions ?? neutralConditions(),
      profile: PERSONAS[0]?.profile ?? defaultProfile(),
      savedListings: [],
      recentStations: [],
      board: {},
      checklists: {},
      vault: {},
      analyses: [],
      notifications: [],
      lastVisitAt: todayISO(),
      setHydrated: (value) => set({ hydrated: value }),
      applyPersona: (persona) =>
        set({
          personaId: persona.id,
          conditions: persona.conditions,
          profile: persona.profile,
        }),
      setPersonaId: (id) => set({ personaId: id }),
      setConditions: (patch) =>
        set((state) => ({
          conditions: { ...state.conditions, ...patch },
          personaId: state.personaId === "custom" ? "custom" : "custom",
        })),
      setProfile: (patch) =>
        set((state) => ({
          profile: { ...state.profile, ...patch },
          personaId: "custom",
        })),
      resetConditions: () => set({ conditions: neutralConditions(), profile: defaultProfile(), personaId: "custom" }),
      resetAll: () =>
        set({
          // 전체 삭제 후에는 샘플 페르소나(사회초년생)가 아니라 빈 "내 조건" 상태로 돌아간다.
          personaId: "custom",
          conditions: neutralConditions(),
          profile: defaultProfile(),
          savedListings: [],
          recentStations: [],
          board: {},
          checklists: {},
          vault: {},
          analyses: [],
          notifications: [],
          lastVisitAt: todayISO(),
        }),
      toggleSavedListing: (listingId) =>
        set((state) => ({
          savedListings: state.savedListings.includes(listingId)
            ? state.savedListings.filter((id) => id !== listingId)
            : [...state.savedListings, listingId],
        })),
      addRecentStation: (stationId) =>
        set((state) => ({
          recentStations: [stationId, ...(state.recentStations ?? []).filter((id) => id !== stationId)].slice(0, 8),
        })),
      setProgramStatus: (programId, status, reason) =>
        set((state) => ({
          board: {
            ...state.board,
            [programId]: { programId, status, reason, updatedAt: new Date().toISOString() },
          },
        })),
      toggleDoc: (programId, docId) =>
        set((state) => {
          const current = state.checklists[programId] ?? {};
          return {
            checklists: {
              ...state.checklists,
              [programId]: { ...current, [docId]: !current[docId] },
            },
          };
        }),
      setVaultEntry: (docId, entry) =>
        set((state) => ({ vault: { ...state.vault, [docId]: entry } })),
      addAnalysis: (record) =>
        set((state) => ({ analyses: [record, ...state.analyses].slice(0, 20) })),
      markNotificationsRead: () =>
        set((state) => ({ notifications: state.notifications.map((n) => ({ ...n, read: true })) })),
      syncNotifications: (items) =>
        set((state) => {
          const previous = new Map(state.notifications.map((n) => [n.id, n.read]));
          const merged = items.map((item) => ({ ...item, read: previous.get(item.id) ?? item.read }));
          const same =
            merged.length === state.notifications.length &&
            merged.every((item, index) => item.id === state.notifications[index]?.id && item.read === state.notifications[index]?.read);
          return same ? {} : { notifications: merged };
        }),
      markVisited: () => {
        if (get().lastVisitAt !== todayISO()) set({ lastVisitAt: todayISO() });
      },
    }),
    {
      name: "jibjung-store-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        personaId: state.personaId,
        conditions: state.conditions,
        profile: state.profile,
        savedListings: state.savedListings,
        recentStations: state.recentStations,
        board: state.board,
        checklists: state.checklists,
        vault: state.vault,
        analyses: state.analyses,
        notifications: state.notifications,
        lastVisitAt: state.lastVisitAt,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

/** localStorage에서 값이 복원된 뒤에만 화면을 그리기 위한 훅 */
export function useHydrated(): boolean {
  const hydrated = useAppStore((s) => s.hydrated);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    if (!useAppStore.getState().hydrated) useAppStore.getState().setHydrated(true);
  }, []);
  return mounted && hydrated;
}
