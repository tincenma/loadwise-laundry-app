import { describe, expect, it } from 'vitest';
import { DEFAULT_MACHINE } from './catalog';
import { planDrying } from './drying';
import { planLoads } from './optimizer';
import { garment } from './test-helpers';
import type { Garment, Machine, Plan } from './types';

/** Every input garment is either in exactly one load or excluded, never both or twice. */
function expectEachGarmentOnce(plan: Plan, input: Garment[]) {
  const seen = [...plan.loads.flatMap((l) => l.garmentIds), ...plan.excluded.map((e) => e.garmentId)];
  expect([...seen].sort()).toEqual(input.map((g) => g.id).sort());
}

function loadOf(plan: Plan, id: string) {
  const load = plan.loads.find((l) => l.garmentIds.includes(id));
  if (!load) throw new Error(`garment ${id} is in no load`);
  return load;
}

describe('planLoads', () => {
  it('returns nothing for an empty basket', () => {
    expect(planLoads([], DEFAULT_MACHINE)).toEqual({ loads: [], excluded: [] });
  });

  it('never mixes colours', () => {
    const tees = [1, 2, 3].map(() => garment({ color: 'white' }));
    const jeans = [1, 2].map(() => garment({ color: 'dark', category: 'jeans', weightKg: 0.7 }));
    const plan = planLoads([...tees, ...jeans], DEFAULT_MACHINE);

    expect(plan.loads).toHaveLength(2);
    expect([...loadOf(plan, tees[0].id).garmentIds].sort()).toEqual(tees.map((g) => g.id).sort());
    expect([...loadOf(plan, jeans[0].id).garmentIds].sort()).toEqual(jeans.map((g) => g.id).sort());
  });

  it('fits 6 kg of white cotton into one Хлопок load', () => {
    const items = Array.from({ length: 12 }, () => garment({ weightKg: 0.5 }));
    const plan = planLoads(items, DEFAULT_MACHINE);

    expect(plan.loads).toHaveLength(1);
    expect(plan.loads[0].programName).toBe('Хлопок');
    expect(plan.loads[0].weightKg).toBeCloseTo(6);
  });

  it('splits 9 kg of white cotton into two loads within 7 kg', () => {
    const items = Array.from({ length: 18 }, () => garment({ weightKg: 0.5 }));
    const plan = planLoads(items, DEFAULT_MACHINE);

    expect(plan.loads).toHaveLength(2);
    for (const load of plan.loads) expect(load.weightKg).toBeLessThanOrEqual(7);
    expectEachGarmentOnce(plan, items);
  });

  it('keeps towels hot and washes a 30° gentle shirt separately', () => {
    const towels = Array.from({ length: 5 }, () => garment({ category: 'towel', prefTemp: 60, weightKg: 0.5 }));
    const shirt = garment({ category: 'shirt', care: 'gentle', maxTemp: 30, weightKg: 0.25 });
    const plan = planLoads([...towels, shirt], DEFAULT_MACHINE);

    expect(loadOf(plan, towels[0].id).temp).toBe(60);
    expect(loadOf(plan, shirt.id).garmentIds).toEqual([shirt.id]);
  });

  it('merges a tee with a 30° gentle shirt and names the shirt as the reason', () => {
    const tee = garment({ name: 'Футболка' });
    const shirt = garment({ name: 'Рубашка', care: 'gentle', maxTemp: 30, weightKg: 0.25 });
    const plan = planLoads([tee, shirt], DEFAULT_MACHINE);

    expect(plan.loads).toHaveLength(1);
    expect(plan.loads[0].programName).toBe('Синтетика');
    expect(plan.loads[0].notes).toContain('Температура 30° — из-за «Рубашка»');
    expect(plan.loads[0].notes).toContain('Программа Синтетика — из-за «Рубашка»');
  });

  it('turns bleach off only in the load with a bleach-forbidding item', () => {
    const noBleach = garment({ name: 'Майка', bleach: false });
    const white = garment({ bleach: true });
    const jeans = garment({ color: 'dark', bleach: true, weightKg: 0.7 });
    const plan = planLoads([noBleach, white, jeans], DEFAULT_MACHINE);

    expect(loadOf(plan, noBleach.id).bleach).toBe(false);
    expect(loadOf(plan, noBleach.id).notes).toContain('Без отбеливателя — из-за «Майка»');
    expect(loadOf(plan, jeans.id).bleach).toBe(true);
  });

  it('marks a nearly empty load as a tail', () => {
    const plan = planLoads([garment({ color: 'light' })], DEFAULT_MACHINE);
    expect(plan.loads[0].tail).toBe(true);
    expect(plan.loads[0].urgent).toBe(false);
  });

  it('never marks an urgent load as a tail and puts it first', () => {
    const urgent = garment({ color: 'light', urgent: true });
    const whites = Array.from({ length: 12 }, () => garment({ weightKg: 0.5 }));
    const plan = planLoads([...whites, urgent], DEFAULT_MACHINE);

    expect(plan.loads[0].garmentIds).toEqual([urgent.id]);
    expect(plan.loads[0].urgent).toBe(true);
    expect(plan.loads[0].tail).toBe(false);
  });

  it('excludes an item too heavy for every fitting program and still plans the rest', () => {
    const blanket = garment({ name: 'Плед', care: 'wool', maxTemp: 30, weightKg: 2.5 });
    const tee = garment();
    const plan = planLoads([blanket, tee], DEFAULT_MACHINE);

    expect(plan.excluded).toEqual([{ garmentId: blanket.id, reason: 'Слишком тяжёлая для подходящих программ (2,5 кг)' }]);
    expect(plan.loads).toHaveLength(1);
    expect(plan.loads[0].garmentIds).toEqual([tee.id]);
  });

  it('excludes dry-clean-only items', () => {
    const coat = garment({ maxTemp: null });
    const plan = planLoads([coat], DEFAULT_MACHINE);
    expect(plan.loads).toEqual([]);
    expect(plan.excluded).toEqual([{ garmentId: coat.id, reason: 'Только химчистка — не стирать в машине' }]);
  });

  it('plans 40 coloured cotton items in under a second with every load within its limit', () => {
    const items = Array.from({ length: 40 }, (_, i) =>
      garment({ color: 'colored', weightKg: Number((0.2 + 0.1 * (i % 6)).toFixed(1)) }),
    );
    const started = performance.now();
    const plan = planLoads(items, DEFAULT_MACHINE);
    const elapsed = performance.now() - started;

    expect(elapsed).toBeLessThan(1000);
    expectEachGarmentOnce(plan, items);
    for (const load of plan.loads) {
      const program = DEFAULT_MACHINE.programs.find((p) => p.id === load.programId)!;
      expect(load.weightKg).toBeLessThanOrEqual(Math.min(program.maxLoadKg, DEFAULT_MACHINE.capacityKg) + 1e-9);
    }
  });
});

describe('planDrying', () => {
  it('line-dries everything when the machine has no dryer', () => {
    const a = garment({ tumbleDry: true });
    const b = garment({ tumbleDry: false });
    expect(planDrying([a, b], DEFAULT_MACHINE)).toEqual({ tumble: [], line: [a.id, b.id], splitDryer: false });
  });

  it('warns that a combo dryer needs two runs for 5 kg of tumble-dry items with a 4 kg limit', () => {
    const combo: Machine = { ...DEFAULT_MACHINE, dryer: 'combo', dryerMaxKg: 4 };
    const towels = Array.from({ length: 10 }, () => garment({ tumbleDry: true, weightKg: 0.5 }));
    const silk = garment({ tumbleDry: false });
    const plan = planDrying([...towels, silk], combo);

    expect(plan.tumble).toEqual(towels.map((g) => g.id));
    expect(plan.line).toEqual([silk.id]);
    expect(plan.splitDryer).toBe(true);
  });

  it('needs one dryer run when tumble-dry items fit the dryer', () => {
    const combo: Machine = { ...DEFAULT_MACHINE, dryer: 'combo', dryerMaxKg: 4 };
    const towels = Array.from({ length: 4 }, () => garment({ tumbleDry: true, weightKg: 0.5 }));
    expect(planDrying(towels, combo).splitDryer).toBe(false);
  });
});
