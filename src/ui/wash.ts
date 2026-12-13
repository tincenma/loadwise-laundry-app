import { TAIL_FILL } from '../core/catalog';
import { programLimitKg } from '../core/rules';
import type { Load, Machine } from '../core/types';

/**
 * Kilograms a load still lacks to stop counting as a near-empty tail, rounded up to 0,1 kg;
 * 0 when it is not short.
 */
export function tailShortfallKg(load: Load, machine: Machine): number {
  const program = machine.programs.find((p) => p.id === load.programId);
  if (!program) return 0;
  const gap = TAIL_FILL * programLimitKg(program, machine) - load.weightKg;
  // The small allowance keeps float noise (0.30000000000000004) from adding a whole step.
  return gap > 1e-9 ? Math.ceil(gap * 10 - 1e-6) / 10 : 0;
}
