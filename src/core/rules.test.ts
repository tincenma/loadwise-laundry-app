import { describe, expect, it } from 'vitest';
import { DEFAULT_MACHINE } from './catalog';
import { chooseProgram, colorClass, excludeReason } from './rules';
import { garment } from './test-helpers';
import type { Machine } from './types';

describe('colorClass', () => {
  it('separates white from dark', () => {
    expect(colorClass(garment({ color: 'white' }))).not.toBe(colorClass(garment({ color: 'dark' })));
  });

  it('separates a bleeding coloured item from non-bleeding coloured items', () => {
    const red = garment({ color: 'colored', bleeds: true });
    const blue = garment({ color: 'colored', bleeds: false });
    expect(colorClass(red)).not.toBe(colorClass(blue));
  });

  it('keeps a bleeding dark item with other dark items', () => {
    const black = garment({ color: 'dark', bleeds: true });
    const navy = garment({ color: 'dark', bleeds: false });
    expect(colorClass(black)).toBe(colorClass(navy));
  });
});

describe('chooseProgram', () => {
  const tee = () => garment({ name: 'Футболка', maxTemp: 60 });
  const towel = () => garment({ name: 'Полотенце', category: 'towel', maxTemp: 60, prefTemp: 60, weightKg: 0.5 });

  it('washes a cotton tee with a towel on Хлопок at 60° with no deficit', () => {
    const choice = chooseProgram([tee(), towel()], DEFAULT_MACHINE);
    expect(choice?.program.name).toBe('Хлопок');
    expect(choice?.temp).toBe(60);
    expect(choice?.deficit).toBe(0);
  });

  it('drops to Синтетика at 30° when a gentle 30° shirt joins, counting the towel deficit', () => {
    const shirt = garment({ name: 'Рубашка', care: 'gentle', maxTemp: 30 });
    const choice = chooseProgram([tee(), towel(), shirt], DEFAULT_MACHINE);
    expect(choice?.program.name).toBe('Синтетика');
    expect(choice?.temp).toBe(30);
    expect(choice?.deficit).toBe(30);
  });

  it('puts a wool sweater on Шерсть', () => {
    const sweater = garment({ category: 'sweater', care: 'wool', maxTemp: 30, weightKg: 0.5 });
    expect(chooseProgram([sweater], DEFAULT_MACHINE)?.program.name).toBe('Шерсть');
  });

  it('refuses a load heavier than the program limit', () => {
    const heavy = garment({ care: 'wool', maxTemp: 30, weightKg: 2.5 });
    expect(chooseProgram([heavy], DEFAULT_MACHINE)).toBeNull();
  });

  it('refuses a do-not-wash item', () => {
    expect(chooseProgram([garment({ maxTemp: null })], DEFAULT_MACHINE)).toBeNull();
  });
});

describe('excludeReason', () => {
  const noWoolMachine: Machine = {
    ...DEFAULT_MACHINE,
    programs: DEFAULT_MACHINE.programs.filter((p) => p.care !== 'wool' && p.care !== 'hand'),
  };

  it('is null for an ordinary washable item', () => {
    expect(excludeReason(garment(), DEFAULT_MACHINE)).toBeNull();
  });

  it('reports a missing program for a wool item on a machine without wool or hand programs', () => {
    const sweater = garment({ care: 'wool', maxTemp: 30 });
    expect(chooseProgram([sweater], noWoolMachine)).toBeNull();
    expect(excludeReason(sweater, noWoolMachine)).toBe('В машине нет подходящей программы');
  });

  it('reports a missing program when the item max temperature is below every program temperature', () => {
    expect(excludeReason(garment({ maxTemp: 15 }), DEFAULT_MACHINE)).toBe('В машине нет подходящей программы');
  });

  it('reports dry-clean-only items', () => {
    expect(excludeReason(garment({ maxTemp: null }), DEFAULT_MACHINE)).toBe('Только химчистка — не стирать в машине');
  });

  it('reports an item too heavy for every program that fits it', () => {
    const blanket = garment({ care: 'wool', maxTemp: 30, weightKg: 2.5 });
    expect(excludeReason(blanket, DEFAULT_MACHINE)).toBe('Слишком тяжёлая для подходящих программ (2,5 кг)');
  });
});
