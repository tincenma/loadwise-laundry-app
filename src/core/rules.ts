import { CARE_RANK } from './catalog';
import type { Garment, Machine, Program } from './types';

export interface ProgramChoice {
  program: Program;
  temp: number;
  /** Σ over items of max(0, prefTemp − temp), °C. */
  deficit: number;
}

/** Tolerance for summed float weights (35 × 0.2 kg must still fit 7 kg). */
const EPS = 1e-9;

/** Items share a load only with items of the same class. */
export function colorClass(g: Garment): string {
  return g.bleeds && g.color !== 'dark' ? `${g.color}:bleeds` : g.color;
}

/** The weight a program can really take on this machine. */
export function programLimitKg(p: Program, machine: Machine): number {
  return Math.min(p.maxLoadKg, machine.capacityKg);
}

/** "2,5" — kilograms the way a Russian reader writes them. */
export function formatKg(kg: number): string {
  return String(Number(kg.toFixed(2))).replace('.', ',');
}

function hottestAllowed(temps: number[], limit: number): number | null {
  let best: number | null = null;
  for (const t of temps) {
    if (t <= limit && (best === null || t > best)) best = t;
  }
  return best;
}

function isBetter(a: ProgramChoice, b: ProgramChoice): boolean {
  if (a.deficit !== b.deficit) return a.deficit < b.deficit;
  const rankA = CARE_RANK[a.program.care];
  const rankB = CARE_RANK[b.program.care];
  if (rankA !== rankB) return rankA < rankB;
  return a.program.maxLoadKg > b.program.maxLoadKg;
}

/** What a set of washable items needs from a program; enough to choose one without the items. */
export interface LoadProfile {
  /** Highest care rank among the items. */
  rank: number;
  /** Lowest max temperature among the items, °C. */
  minMax: number;
  weight: number;
  /** Preferred temperatures of the items that have one. */
  prefs: number[];
}

/** The profile of washable items, or null when one of them must not be washed. */
export function profileOf(items: Garment[]): LoadProfile | null {
  const profile: LoadProfile = { rank: 0, minMax: Infinity, weight: 0, prefs: [] };
  for (const g of items) {
    if (g.maxTemp === null) return null;
    profile.rank = Math.max(profile.rank, CARE_RANK[g.care]);
    profile.minMax = Math.min(profile.minMax, g.maxTemp);
    profile.weight += g.weightKg;
    if (g.prefTemp !== null) profile.prefs.push(g.prefTemp);
  }
  return profile;
}

/** chooseProgram for a profile; the optimizer updates profiles in place instead of rebuilding item lists. */
export function chooseForProfile(profile: LoadProfile, machine: Machine, ignoreWeight = false): ProgramChoice | null {
  let best: ProgramChoice | null = null;
  for (const program of machine.programs) {
    if (CARE_RANK[program.care] < profile.rank) continue;
    if (!ignoreWeight && profile.weight > programLimitKg(program, machine) + EPS) continue;
    const temp = hottestAllowed(program.temps, profile.minMax);
    if (temp === null) continue;
    let deficit = 0;
    for (const pref of profile.prefs) {
      if (pref > temp) deficit += pref - temp;
    }
    const choice = { program, temp, deficit };
    if (best === null || isBetter(choice, best)) best = choice;
  }
  return best;
}

/**
 * The program and temperature for washing these items together, or null when no program
 * is gentle enough, cool enough and large enough for all of them.
 */
export function chooseProgram(items: Garment[], machine: Machine, ignoreWeight = false): ProgramChoice | null {
  if (items.length === 0) return null;
  const profile = profileOf(items);
  return profile === null ? null : chooseForProfile(profile, machine, ignoreWeight);
}

/** Why this item cannot be washed in this machine at all, or null when it can. */
export function excludeReason(g: Garment, machine: Machine): string | null {
  if (g.maxTemp === null) return 'Только химчистка — не стирать в машине';
  if (chooseProgram([g], machine) !== null) return null;
  if (chooseProgram([g], machine, true) !== null) {
    return `Слишком тяжёлая для подходящих программ (${formatKg(g.weightKg)} кг)`;
  }
  return 'В машине нет подходящей программы';
}
