import { describe, expect, it } from 'vitest';
import { garment } from '../core/test-helpers';
import { careSummary, itemsWord, loadsWord, parseNum } from './format';

describe('careSummary', () => {
  it('describes an ordinary item by temperature and weight', () => {
    expect(careSummary(garment({ maxTemp: 60, weightKg: 0.2 }))).toBe('60° · 0,2 кг');
  });

  it('names gentleness and the things the item must avoid', () => {
    const shirt = garment({ maxTemp: 40, care: 'gentle', bleach: false, tumbleDry: false, bleeds: true, weightKg: 0.25 });
    expect(careSummary(shirt)).toBe('40°, бережная, без отбеливателя, без сушилки, линяет · 0,25 кг');
  });

  it('says hand wash instead of a temperature', () => {
    expect(careSummary(garment({ care: 'hand', maxTemp: 40, weightKg: 0.3 }))).toBe('ручная стирка · 0,3 кг');
  });

  it('says do not wash for dry-clean-only items', () => {
    expect(careSummary(garment({ maxTemp: null, weightKg: 1.2 }))).toBe('не стирать · 1,2 кг');
  });
});

describe('itemsWord', () => {
  it.each([
    [1, 'вещь'],
    [2, 'вещи'],
    [4, 'вещи'],
    [5, 'вещей'],
    [11, 'вещей'],
    [12, 'вещей'],
    [21, 'вещь'],
    [22, 'вещи'],
    [25, 'вещей'],
  ])('%i → %s', (n, word) => {
    expect(itemsWord(n)).toBe(word);
  });
});

describe('loadsWord', () => {
  it.each([
    [1, 'партия'],
    [3, 'партии'],
    [5, 'партий'],
    [11, 'партий'],
    [21, 'партия'],
  ])('%i → %s', (n, word) => {
    expect(loadsWord(n)).toBe(word);
  });
});

describe('parseNum', () => {
  it.each([
    ['1,5', 1.5],
    ['1.5', 1.5],
    [' 7 ', 7],
    ['', null],
    ['abc', null],
    ['1,', 1],
  ])('%j → %j', (text, value) => {
    expect(parseNum(text)).toBe(value);
  });
});
