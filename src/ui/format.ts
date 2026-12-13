import { CARE_LABEL } from '../core/catalog';
import { formatKg } from '../core/rules';
import type { Garment } from '../core/types';

/** "40°, бережная, без отбеливателя · 0,5 кг" */
export function careSummary(g: Garment): string {
  const parts: string[] = [];
  if (g.maxTemp === null) parts.push('не стирать');
  else if (g.care === 'hand') parts.push('ручная стирка');
  else {
    parts.push(`${g.maxTemp}°`);
    if (g.care !== 'normal') parts.push(CARE_LABEL[g.care].toLowerCase());
  }
  if (!g.bleach) parts.push('без отбеливателя');
  if (!g.tumbleDry) parts.push('без сушилки');
  if (g.bleeds) parts.push('линяет');
  return `${parts.join(', ')} · ${formatKg(g.weightKg)} кг`;
}

/** Russian plural form for a count: one (1, 21), few (2–4, 22–24), many (5–20, 25…). */
function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function itemsWord(n: number): string {
  return plural(n, 'вещь', 'вещи', 'вещей');
}

export function loadsWord(n: number): string {
  return plural(n, 'партия', 'партии', 'партий');
}

/** "1,5" or "1.5" → 1.5; null for empty text or anything that is not a number. */
export function parseNum(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}
