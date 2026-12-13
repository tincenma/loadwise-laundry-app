import { CARE_RANK, CATEGORIES, COLOR_LABEL, DEFAULT_MACHINE } from '../core/catalog';
import type { Garment, Machine, Program } from '../core/types';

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

type Fields = Record<string, unknown>;

const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null;
const isText = (v: unknown): v is string => typeof v === 'string';
const isFlag = (v: unknown): v is boolean => typeof v === 'boolean';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isPositive = (v: unknown): v is number => isNum(v) && v > 0;
const isNumOrNull = (v: unknown) => v === null || isNum(v);
const oneOf = (keys: object) => (v: unknown) => isText(v) && Object.prototype.hasOwnProperty.call(keys, v);
const isCare = oneOf(CARE_RANK);
const isColor = oneOf(COLOR_LABEL);
const isCategory = oneOf(CATEGORIES);
const isStatus = oneOf({ clean: 1, basket: 1, postponed: 1 });
const isDryer = oneOf({ none: 1, separate: 1, combo: 1 });

function isProgram(p: unknown): p is Program {
  return (
    isObject(p) &&
    isText(p.id) &&
    isText(p.name) &&
    Array.isArray(p.temps) &&
    p.temps.every(isNum) &&
    isPositive(p.maxLoadKg) &&
    isCare(p.care) &&
    isFlag(p.hygieneSteam)
  );
}

function isMachine(m: unknown): m is Machine {
  return (
    isObject(m) &&
    isText(m.name) &&
    isPositive(m.capacityKg) &&
    isDryer(m.dryer) &&
    isNum(m.dryerMaxKg) &&
    Array.isArray(m.programs) &&
    m.programs.every(isProgram)
  );
}

function isGarment(g: unknown): g is Garment {
  return (
    isObject(g) &&
    isText(g.id) &&
    isText(g.name) &&
    isCategory(g.category) &&
    isNumOrNull(g.maxTemp) &&
    isCare(g.care) &&
    isFlag(g.bleach) &&
    isFlag(g.tumbleDry) &&
    isColor(g.color) &&
    isFlag(g.bleeds) &&
    isPositive(g.weightKg) &&
    isNumOrNull(g.prefTemp) &&
    isStatus(g.status) &&
    isFlag(g.urgent)
  );
}

/** Every field the screens and the planner read, so a state that passes can always be drawn. */
function isAppState(value: unknown): value is AppState {
  return (
    isObject(value) &&
    value.version === 1 &&
    isMachine(value.machine) &&
    Array.isArray(value.garments) &&
    value.garments.every(isGarment)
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
