import { ALPHA, BETA, CARE_RANK, NODE_BUDGET, TAIL_FILL } from './catalog';
import { planDrying } from './drying';
import {
  chooseForProfile,
  chooseProgram,
  colorClass,
  excludeReason,
  profileOf,
  programLimitKg,
  type LoadProfile,
  type ProgramChoice,
} from './rules';
import type { Excluded, Garment, Load, Machine, Plan } from './types';

interface Bin {
  items: Garment[];
  profile: LoadProfile;
  choice: ProgramChoice;
}

function loadCost(choice: ProgramChoice, weightKg: number, machine: Machine): number {
  return 1 + ALPHA * choice.deficit + BETA * (1 - weightKg / programLimitKg(choice.program, machine));
}

function groupsCost(groups: Garment[][], machine: Machine): number {
  let total = 0;
  for (const group of groups) {
    const choice = chooseProgram(group, machine)!;
    total += loadCost(choice, profileOf(group)!.weight, machine);
  }
  return total;
}

/**
 * Split washable items of one colour class into loads with the lowest cost.
 * First Fit Decreasing gives the starting answer; branch and bound improves it
 * until it has searched NODE_BUDGET nodes.
 */
function packClass(items: Garment[], machine: Machine): Garment[][] {
  const sorted = [...items].sort((a, b) => CARE_RANK[b.care] - CARE_RANK[a.care] || b.weightKg - a.weightKg);

  const seed: Garment[][] = [];
  for (const g of sorted) {
    const target = seed.find((group) => chooseProgram([...group, g], machine) !== null);
    if (target) target.push(g);
    else seed.push([g]);
  }
  let best = seed;
  let bestCost = groupsCost(seed, machine);

  const bins: Bin[] = [];
  let nodes = 0;

  // bound = loads opened + ALPHA × deficits so far. Adding an item can only cool a load
  // or narrow its programs, so deficits never shrink and the bound never overestimates.
  const search = (i: number, bound: number): void => {
    nodes += 1;
    if (nodes > NODE_BUDGET) return;
    if (i === sorted.length) {
      let cost = 0;
      for (const bin of bins) cost += loadCost(bin.choice, bin.profile.weight, machine);
      if (cost < bestCost - 1e-12) {
        bestCost = cost;
        best = bins.map((bin) => [...bin.items]);
      }
      return;
    }

    const g = sorted[i];
    for (const bin of bins) {
      const p = bin.profile;
      const { rank, minMax, weight } = p;
      p.rank = Math.max(rank, CARE_RANK[g.care]);
      p.minMax = Math.min(minMax, g.maxTemp!);
      p.weight = weight + g.weightKg;
      if (g.prefTemp !== null) p.prefs.push(g.prefTemp);

      const choice = chooseForProfile(p, machine);
      if (choice !== null) {
        const next = bound + ALPHA * (choice.deficit - bin.choice.deficit);
        if (next < bestCost) {
          const previous = bin.choice;
          bin.choice = choice;
          bin.items.push(g);
          search(i + 1, next);
          bin.items.pop();
          bin.choice = previous;
        }
      }

      if (g.prefTemp !== null) p.prefs.pop();
      p.rank = rank;
      p.minMax = minMax;
      p.weight = weight;
      if (nodes > NODE_BUDGET) return;
    }

    const profile = profileOf([g])!;
    const choice = chooseForProfile(profile, machine);
    if (choice === null) return;
    const next = bound + 1 + ALPHA * choice.deficit;
    if (next < bestCost) {
      bins.push({ items: [g], profile, choice });
      search(i + 1, next);
      bins.pop();
    }
  };
  search(0, 0);

  return best;
}

function notesFor(items: Garment[], choice: ProgramChoice): string[] {
  const notes: string[] = [];

  const coolest = items.reduce((a, b) => (b.maxTemp! < a.maxTemp! ? b : a));
  if (items.some((g) => g.maxTemp! > coolest.maxTemp!)) {
    notes.push(`Температура ${choice.temp}° — из-за «${coolest.name}»`);
  }

  const noBleach = items.find((g) => !g.bleach);
  if (noBleach && items.some((g) => g.bleach)) {
    notes.push(`Без отбеливателя — из-за «${noBleach.name}»`);
  }

  const gentlest = items.reduce((a, b) => (CARE_RANK[b.care] > CARE_RANK[a.care] ? b : a));
  const roughest = Math.min(...items.map((g) => CARE_RANK[g.care]));
  if (CARE_RANK[gentlest.care] > roughest && CARE_RANK[choice.program.care] > roughest) {
    notes.push(`Программа ${choice.program.name} — из-за «${gentlest.name}»`);
  }

  return notes;
}

function buildLoad(items: Garment[], machine: Machine): Load {
  const choice = chooseProgram(items, machine)!;
  const weightKg = items.reduce((sum, g) => sum + g.weightKg, 0);
  const fill = weightKg / programLimitKg(choice.program, machine);
  const urgent = items.some((g) => g.urgent);
  return {
    id: '',
    programId: choice.program.id,
    programName: choice.program.name,
    temp: choice.temp,
    bleach: items.every((g) => g.bleach),
    garmentIds: items.map((g) => g.id),
    weightKg,
    fill,
    tail: fill < TAIL_FILL && !urgent,
    urgent,
    notes: notesFor(items, choice),
    steamHint: choice.program.hygieneSteam && choice.deficit > 0,
    dry: planDrying(items, machine),
  };
}

/** Wash loads for the garments to wash now, plus the garments this machine cannot wash. */
export function planLoads(garments: Garment[], machine: Machine): Plan {
  const excluded: Excluded[] = [];
  const byClass = new Map<string, Garment[]>();
  for (const g of garments) {
    const reason = excludeReason(g, machine);
    if (reason !== null) {
      excluded.push({ garmentId: g.id, reason });
      continue;
    }
    const key = colorClass(g);
    const group = byClass.get(key);
    if (group) group.push(g);
    else byClass.set(key, [g]);
  }

  const loads: Load[] = [];
  for (const items of byClass.values()) {
    for (const group of packClass(items, machine)) loads.push(buildLoad(group, machine));
  }
  loads.sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.fill - a.fill);
  loads.forEach((load, i) => {
    load.id = `load-${i + 1}`;
  });

  return { loads, excluded };
}
