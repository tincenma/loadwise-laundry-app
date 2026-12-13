import { describe, expect, it } from 'vitest';
import { CARE_RANK, CATEGORIES, DEFAULT_MACHINE } from './catalog';

describe('catalog', () => {
  it('orders care levels from normal to hand', () => {
    expect(CARE_RANK.normal).toBeLessThan(CARE_RANK.gentle);
    expect(CARE_RANK.gentle).toBeLessThan(CARE_RANK.delicate);
    expect(CARE_RANK.delicate).toBeLessThan(CARE_RANK.wool);
    expect(CARE_RANK.wool).toBeLessThan(CARE_RANK.hand);
  });

  it('keeps every default program within the machine capacity', () => {
    for (const p of DEFAULT_MACHINE.programs) {
      expect(p.maxLoadKg).toBeLessThanOrEqual(DEFAULT_MACHINE.capacityKg);
    }
  });

  it('gives every category a positive weight', () => {
    for (const c of Object.values(CATEGORIES)) {
      expect(c.weightKg).toBeGreaterThan(0);
    }
  });
});
