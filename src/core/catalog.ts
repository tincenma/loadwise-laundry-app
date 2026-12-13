import type { CareLevel, Category, ColorGroup, Machine } from './types';

export const CARE_RANK: Record<CareLevel, number> = {
  normal: 0,
  gentle: 1,
  delicate: 2,
  wool: 3,
  hand: 4,
};

export const CARE_LABEL: Record<CareLevel, string> = {
  normal: 'Обычная',
  gentle: 'Бережная',
  delicate: 'Деликатная',
  wool: 'Шерсть',
  hand: 'Ручная',
};

export const COLOR_LABEL: Record<ColorGroup, string> = {
  white: 'Белое',
  light: 'Светлое',
  colored: 'Цветное',
  dark: 'Тёмное',
};

export const CATEGORIES: Record<Category, { label: string; weightKg: number; prefTemp: number | null }> = {
  tshirt: { label: 'Футболка', weightKg: 0.2, prefTemp: null },
  shirt: { label: 'Рубашка', weightKg: 0.25, prefTemp: null },
  jeans: { label: 'Джинсы', weightKg: 0.7, prefTemp: null },
  trousers: { label: 'Брюки', weightKg: 0.5, prefTemp: null },
  sweater: { label: 'Свитер', weightKg: 0.5, prefTemp: null },
  underwear: { label: 'Нижнее бельё', weightKg: 0.1, prefTemp: 60 },
  socks: { label: 'Носки', weightKg: 0.05, prefTemp: null },
  towel: { label: 'Полотенце', weightKg: 0.5, prefTemp: 60 },
  bedding: { label: 'Постельное бельё', weightKg: 1.0, prefTemp: 60 },
  sportswear: { label: 'Спортивная одежда', weightKg: 0.25, prefTemp: null },
  outerwear: { label: 'Верхняя одежда', weightKg: 1.2, prefTemp: null },
  other: { label: 'Другое', weightKg: 0.3, prefTemp: null },
};

/** Cost per °C of under-heating, per item. */
export const ALPHA = 0.02;
/** Cost of an empty drum (scaled by the unused share of the program limit). */
export const BETA = 0.3;
/** Loads filled below this share (and without urgent items) are a "tail". */
export const TAIL_FILL = 0.4;
/** Branch-and-bound search stops after this many nodes and keeps the best plan found. */
export const NODE_BUDGET = 200_000;

export const DEFAULT_MACHINE: Machine = {
  name: 'Моя машина',
  capacityKg: 7,
  dryer: 'none',
  dryerMaxKg: 0,
  programs: [
    { id: 'cotton', name: 'Хлопок', care: 'normal', temps: [20, 30, 40, 60, 90], maxLoadKg: 7, hygieneSteam: false },
    { id: 'synthetic', name: 'Синтетика', care: 'gentle', temps: [20, 30, 40, 60], maxLoadKg: 3.5, hygieneSteam: false },
    { id: 'delicate', name: 'Деликатная', care: 'delicate', temps: [20, 30, 40], maxLoadKg: 2, hygieneSteam: false },
    { id: 'wool', name: 'Шерсть', care: 'wool', temps: [20, 30, 40], maxLoadKg: 2, hygieneSteam: false },
    { id: 'hand', name: 'Ручная стирка', care: 'hand', temps: [20, 30], maxLoadKg: 2, hygieneSteam: false },
  ],
};
