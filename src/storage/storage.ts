import type { AppState } from '../types';
import { createInitialState, normalizeState } from './state';

const STORAGE_KEY = 'fluenta.app-state.v1';

/**
 * Depolama katmanı arayüzü. LocalStorage'dan SQLite veya uzak API'ye geçmek
 * için yalnızca bu adaptörün değiştirilmesi yeterli.
 */
export interface StorageAdapter {
  load: () => AppState;
  save: (state: AppState) => void;
  clear: () => void;
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    load: () => {
      if (typeof window === 'undefined') return createInitialState();
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (!saved) return createInitialState();
        return normalizeState(JSON.parse(saved) as Partial<AppState>);
      } catch {
        return createInitialState();
      }
    },
    save: (state) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Kota dolu veya gizli mod: uygulama oturum boyunca bellekte çalışmaya devam eder.
      }
    },
    clear: () => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // yoksay
      }
    },
  };
}

export const storage = createLocalStorageAdapter();
