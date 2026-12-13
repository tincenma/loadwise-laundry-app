import { describe, expect, it } from 'vitest';
import { DEFAULT_MACHINE } from '../core/catalog';
import { garment } from '../core/test-helpers';
import {
  STORAGE_KEY,
  exportState,
  importState,
  loadState,
  markWashed,
  newId,
  postpone,
  saveState,
  toWash,
  type AppState,
} from './store';

const defaults: AppState = { version: 1, machine: DEFAULT_MACHINE, garments: [] };

function stateWith(...garments: AppState['garments']): AppState {
  return { version: 1, machine: DEFAULT_MACHINE, garments };
}

describe('loadState', () => {
  it('starts with defaults when there is no storage', () => {
    expect(loadState(null)).toEqual(defaults);
  });

  it('starts with defaults when the key is missing', () => {
    expect(loadState({ getItem: () => null })).toEqual(defaults);
  });

  it('starts with defaults when the saved JSON is corrupted', () => {
    expect(loadState({ getItem: () => '{oops' })).toEqual(defaults);
  });

  it('starts with defaults when the saved JSON has the wrong shape', () => {
    expect(loadState({ getItem: () => '{"version":1}' })).toEqual(defaults);
  });

  it('starts with defaults when storage throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(loadState(throwing)).toEqual(defaults);
  });

  it('reads back what was saved under the storage key', () => {
    const saved = stateWith(garment({ name: 'Свитер' }));
    const store = new Map<string, string>();
    expect(saveState({ setItem: (k, v) => void store.set(k, v) }, saved)).toBe(true);
    expect([...store.keys()]).toEqual([STORAGE_KEY]);
    expect(loadState({ getItem: (k) => store.get(k) ?? null })).toEqual(saved);
  });

  it('does not hand out the default machine object itself', () => {
    const state = loadState(null);
    state.machine.programs.pop();
    expect(DEFAULT_MACHINE.programs).toHaveLength(5);
  });
});

describe('saveState', () => {
  it('reports failure instead of throwing when storage is full', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(saveState(full, defaults)).toBe(false);
  });

  it('reports failure when there is no storage', () => {
    expect(saveState(null, defaults)).toBe(false);
  });
});

describe('backup', () => {
  it('restores exactly what was exported', () => {
    const state = stateWith(garment({ name: 'Джинсы', color: 'dark' }), garment({ status: 'postponed' }));
    expect(importState(exportState(state))).toEqual(state);
  });

  it('rejects a file that is not a backup', () => {
    expect(() => importState('{}')).toThrow('Неверный файл резервной копии');
  });

  it('rejects a file that is not JSON', () => {
    expect(() => importState('not json')).toThrow('Неверный файл резервной копии');
  });

  // A backup the screens cannot draw would be saved and then blank the app on every start.
  it.each([
    ['an unknown category', { category: 'hat' }],
    ['a weight that is not a positive number', { weightKg: 0 }],
    ['a missing care level', { care: undefined }],
    ['a max temperature that is text', { maxTemp: '40' }],
    ['an unknown status', { status: 'lost' }],
  ])('rejects a garment with %s', (_, broken) => {
    const json = JSON.stringify(stateWith({ ...garment(), ...broken } as never));
    expect(() => importState(json)).toThrow('Неверный файл резервной копии');
  });

  it.each([
    ['no temperature list', { temps: undefined }],
    ['a max load of zero', { maxLoadKg: 0 }],
    ['an unknown care level', { care: 'boil' }],
  ])('rejects a program with %s', (_, broken) => {
    const machine = { ...DEFAULT_MACHINE, programs: [{ ...DEFAULT_MACHINE.programs[0], ...broken }] };
    const json = JSON.stringify({ version: 1, machine, garments: [] });
    expect(() => importState(json)).toThrow('Неверный файл резервной копии');
  });

  it('rejects a machine with an unknown dryer type', () => {
    const json = JSON.stringify({ version: 1, machine: { ...DEFAULT_MACHINE, dryer: 'sun' }, garments: [] });
    expect(() => importState(json)).toThrow('Неверный файл резервной копии');
  });
});

describe('loadState with a damaged garment', () => {
  it('starts with defaults instead of a state the screens cannot draw', () => {
    const raw = JSON.stringify(stateWith({ ...garment(), category: 'hat' } as never));
    expect(loadState({ getItem: () => raw })).toEqual(defaults);
  });
});

describe('garment status', () => {
  it('marks only the given garments as washed and clears their urgency', () => {
    const a = garment({ status: 'basket', urgent: true });
    const b = garment({ status: 'basket', urgent: true });
    const next = markWashed(stateWith(a, b), [a.id]);
    expect(next.garments).toEqual([{ ...a, status: 'clean', urgent: false }, b]);
  });

  it('postpones only the given garments', () => {
    const a = garment({ status: 'basket' });
    const b = garment({ status: 'basket' });
    const next = postpone(stateWith(a, b), [b.id]);
    expect(next.garments).toEqual([a, { ...b, status: 'postponed' }]);
  });

  it('washes basket and postponed garments, not clean ones', () => {
    const inBasket = garment({ status: 'basket' });
    const postponed = garment({ status: 'postponed' });
    const clean = garment({ status: 'clean' });
    expect(toWash(stateWith(inBasket, postponed, clean))).toEqual([inBasket, postponed]);
  });
});

describe('newId', () => {
  it('gives different ids on each call', () => {
    const ids = new Set(Array.from({ length: 100 }, () => newId()));
    expect(ids.size).toBe(100);
  });
});
