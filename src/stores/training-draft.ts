import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const DRAFT_STORAGE_KEY = 'training-draft';

export interface DraftSet {
  setNumber: number;
  reps: number;
  durationSeconds: number;
  weightKg: number;
  restSeconds: number;
  isCompleted: boolean;
}

export interface DraftMovement {
  movementId: string;
  movementName: string;
  category: 'count' | 'time';
  sortOrder: number;
  sets: DraftSet[];
}

export interface TrainingDraft {
  planId: string;
  name: string;
  startedAt: string;
  note?: string;
  movements: DraftMovement[];
}

interface TrainingDraftState {
  draft: TrainingDraft | null;
  setDraft: (draft: TrainingDraft) => void;
  updateDraft: (updates: Partial<TrainingDraft>) => void;
  updateMovement: (index: number, movement: DraftMovement) => void;
  addMovement: (movement: DraftMovement) => void;
  removeMovement: (index: number) => void;
  reorderMovements: (from: number, to: number) => void;
  clearDraft: () => void;
  hasDraft: () => boolean;
}

export const useTrainingDraft = create<TrainingDraftState>()(
  persist(
    (set, get) => ({
      draft: null,

      setDraft: (draft) => set({ draft }),

      updateDraft: (updates) =>
        set((state) => ({
          draft: state.draft ? { ...state.draft, ...updates } : null,
        })),

      updateMovement: (index, movement) =>
        set((state) => {
          if (!state.draft) return state;
          const movements = [...state.draft.movements];
          movements[index] = movement;
          return { draft: { ...state.draft, movements } };
        }),

      addMovement: (movement) =>
        set((state) => {
          if (!state.draft) return state;
          return {
            draft: {
              ...state.draft,
              movements: [...state.draft.movements, movement],
            },
          };
        }),

      removeMovement: (index) =>
        set((state) => {
          if (!state.draft) return state;
          return {
            draft: {
              ...state.draft,
              movements: state.draft.movements.filter((_, i) => i !== index),
            },
          };
        }),

      reorderMovements: (from, to) =>
        set((state) => {
          if (!state.draft) return state;
          const movements = [...state.draft.movements];
          const [moved] = movements.splice(from, 1);
          movements.splice(to, 0, moved);
          return { draft: { ...state.draft, movements } };
        }),

      clearDraft: () => {
        set({ draft: null });
      },

      hasDraft: () => get().draft !== null,
    }),
    { name: DRAFT_STORAGE_KEY, storage: createJSONStorage(() => localStorage) }
  )
);
