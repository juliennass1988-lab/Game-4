import { SAVE_KEY } from './balance.js';
import type { KitId, SaveData } from './types.js';

export const defaultSave = (): SaveData => ({ totalCores: 0, bestDepth: 0, bestCrystals: 0, runsPlayed: 0, unlockedKits: [], selectedKit: null });

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return { ...defaultSave(), ...parsed, unlockedKits: parsed.unlockedKits ?? [] };
  } catch { return defaultSave(); }
}

export function storeSave(save: SaveData): void { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
export function resetSave(): SaveData { const save = defaultSave(); storeSave(save); return save; }
export function unlockKit(save: SaveData, id: KitId, cost: number): SaveData {
  if (save.totalCores < cost || save.unlockedKits.includes(id)) return save;
  const next = { ...save, totalCores: save.totalCores - cost, unlockedKits: [...save.unlockedKits, id], selectedKit: id };
  storeSave(next); return next;
}
export function selectKit(save: SaveData, id: KitId | null): SaveData { const next = { ...save, selectedKit: id }; storeSave(next); return next; }
