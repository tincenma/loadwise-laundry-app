import type { Garment } from './types';

let counter = 0;

/** A washable white cotton tee in the basket; override what the test is about. */
export function garment(overrides: Partial<Garment> = {}): Garment {
  counter += 1;
  return {
    id: `g${counter}`,
    name: `Вещь ${counter}`,
    category: 'tshirt',
    maxTemp: 60,
    care: 'normal',
    bleach: true,
    tumbleDry: true,
    color: 'white',
    bleeds: false,
    weightKg: 0.2,
    prefTemp: null,
    status: 'basket',
    urgent: false,
    ...overrides,
  };
}
