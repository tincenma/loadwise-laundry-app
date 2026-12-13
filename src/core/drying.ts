import type { DryPlan, Garment, Machine } from './types';

/** Split one washed load into dryer and line; drying never splits a wash load. */
export function planDrying(items: Garment[], machine: Machine): DryPlan {
  if (machine.dryer === 'none') {
    return { tumble: [], line: items.map((g) => g.id), splitDryer: false };
  }
  const tumble = items.filter((g) => g.tumbleDry);
  const line = items.filter((g) => !g.tumbleDry);
  const tumbleKg = tumble.reduce((sum, g) => sum + g.weightKg, 0);
  return {
    tumble: tumble.map((g) => g.id),
    line: line.map((g) => g.id),
    splitDryer: tumbleKg > machine.dryerMaxKg + 1e-9,
  };
}
