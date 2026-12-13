import { describe, expect, it } from 'vitest';
import { DEFAULT_MACHINE } from '../core/catalog';
import type { Load, Machine } from '../core/types';
import { tailShortfallKg } from './wash';

function load(overrides: Partial<Load>): Load {
  return {
    id: 'load-1',
    programId: 'cotton',
    programName: 'Хлопок',
    temp: 40,
    bleach: true,
    garmentIds: ['g1'],
    weightKg: 0.2,
    fill: 0.2 / 7,
    tail: true,
    urgent: false,
    notes: [],
    steamHint: false,
    dry: { tumble: [], line: ['g1'], splitDryer: false },
    ...overrides,
  };
}

describe('tailShortfallKg', () => {
  it('is what a 0,2 kg cotton load lacks to reach 40% of 7 kg', () => {
    expect(tailShortfallKg(load({ weightKg: 0.2 }), DEFAULT_MACHINE)).toBe(2.6);
  });

  it('rounds up to a tenth of a kilogram without float noise adding a step', () => {
    const wool = load({ programId: 'wool', weightKg: 0.5 });
    expect(tailShortfallKg(wool, DEFAULT_MACHINE)).toBe(0.3);
  });

  it('rounds a gap of 0,25 kg up to 0,3', () => {
    const wool = load({ programId: 'wool', weightKg: 0.55 });
    expect(tailShortfallKg(wool, DEFAULT_MACHINE)).toBe(0.3);
  });

  it('measures against the machine capacity when it is below the program limit', () => {
    const small: Machine = { ...DEFAULT_MACHINE, capacityKg: 5 };
    expect(tailShortfallKg(load({ weightKg: 0.5 }), small)).toBe(1.5);
  });

  it('is zero once the load is past the tail threshold', () => {
    expect(tailShortfallKg(load({ weightKg: 3 }), DEFAULT_MACHINE)).toBe(0);
  });

  it('is zero when the program has since been deleted', () => {
    expect(tailShortfallKg(load({ programId: 'gone' }), DEFAULT_MACHINE)).toBe(0);
  });
});
