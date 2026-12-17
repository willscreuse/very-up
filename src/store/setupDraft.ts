import { create } from 'zustand';

import { DEFAULT_SELECTION, normalizeEras, normalizeSelection, type PackEras } from '@/data/packs';
import type { Settings } from '@/game/types';

/**
 * Choix des catégories en cours de préparation d'une partie.
 * Partagé entre l'écran « Nouvelle partie » et la page « Catégories ».
 */
interface SetupDraft {
  selection: string[];
  eras: PackEras;
  randomMode: boolean;
  /** Repart de la dernière configuration (ou des valeurs par défaut). */
  init: (settings?: Settings) => void;
  setSelection: (selection: string[]) => void;
  setEras: (eras: PackEras) => void;
  setRandomMode: (on: boolean) => void;
}

export const useSetupDraft = create<SetupDraft>()((set) => ({
  selection: DEFAULT_SELECTION,
  eras: {},
  randomMode: false,
  init: (settings) =>
    set({
      selection: normalizeSelection(settings?.packIds ?? DEFAULT_SELECTION),
      eras: normalizeEras(settings?.packEras),
      randomMode: settings?.randomMode ?? false,
    }),
  setSelection: (selection) => set({ selection: normalizeSelection(selection) }),
  setEras: (eras) => set({ eras }),
  setRandomMode: (randomMode) => set({ randomMode }),
}));
