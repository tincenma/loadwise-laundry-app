import { DEFAULT_MACHINE } from '../core/catalog';
import type { Garment, Machine } from '../core/types';

export interface AppState {
  version: 1;
  machine: Machine;
  garments: Garment[];
}

export const STORAGE_KEY = 'laundry-mvp-v1';

const BAD_BACKUP = 'Неверный файл резервной копии';

function defaults(): AppState {
  return { version: 1, machine: structuredClone(DEFAULT_MACHINE), garments: [] };
}

function isAppState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<AppState>;
  return (
    v.version === 1 &&
    typeof v.machine === 'object' &&
    v.machine !== null &&
    Array.isArray(v.machine.programs) &&
    Array.isArray(v.garments)
  );
}

/** Saved state, or defaults when storage is missing, blocked or holds something unreadable. */
export function loadState(storage: Pick<Storage, 'getItem'> | null): AppState {
  if (storage === null) return defaults();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return defaults();
    const parsed: unknown = JSON.parse(raw);
    return isAppState(parsed) ? parsed : defaults();
  } catch {
    return defaults();
  }
}

/** true when saved; false (never a throw) when storage is missing, full or blocked. */
export function saveState(storage: Pick<Storage, 'setItem'> | null, s: AppState): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function exportState(s: AppState): string {
  return JSON.stringify(s, null, 2);
}

export function importState(json: string): AppState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error(BAD_BACKUP);
  }
  if (!isAppState(parsed)) throw new Error(BAD_BACKUP);
  return parsed;
}

function updateGarments(s: AppState, ids: string[], change: (g: Garment) => Garment): AppState {
  const selected = new Set(ids);
  return { ...s, garments: s.garments.map((g) => (selected.has(g.id) ? change(g) : g)) };
}

export function markWashed(s: AppState, ids: string[]): AppState {
  return updateGarments(s, ids, (g) => ({ ...g, status: 'clean', urgent: false }));
}

export function postpone(s: AppState, ids: string[]): AppState {
  return updateGarments(s, ids, (g) => ({ ...g, status: 'postponed' }));
}

/** Garments in the basket now, including those postponed last time. */
export function toWash(s: AppState): Garment[] {
  return s.garments.filter((g) => g.status === 'basket' || g.status === 'postponed');
}

let sequence = 0;

export function newId(): string {
  sequence += 1;
  return `${Date.now().toString(36)}-${sequence.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
