import { useState } from 'react';
import { CATEGORIES, COLOR_LABEL } from '../core/catalog';
import type { CareLevel, Category, ColorGroup, Garment } from '../core/types';
import { Chips, ConfirmButton, NumberField } from './controls';
import { BleachIcon, DryerIcon, TubIcon } from './icons';

type Wash = 'none' | 'hand' | 30 | 40 | 50 | 60 | 70 | 95;
const WASH_TEMPS = [30, 40, 50, 60, 70, 95] as const;

function washOf(g: Garment): Wash {
  if (g.maxTemp === null) return 'none';
  if (g.care === 'hand') return 'hand';
  const fitting = WASH_TEMPS.filter((t) => t <= g.maxTemp!);
  return fitting.length ? fitting[fitting.length - 1] : 30;
}

function barsOf(care: CareLevel): 0 | 1 | 2 {
  if (care === 'gentle') return 1;
  if (care === 'delicate') return 2;
  return 0;
}

const BAR_CARE: CareLevel[] = ['normal', 'gentle', 'delicate'];
const COLORS: ColorGroup[] = ['white', 'light', 'colored', 'dark'];

export function GarmentForm(props: {
  garment: Garment;
  isNew: boolean;
  onSave: (g: Garment) => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const [g, setG] = useState<Garment>(props.garment);
  const wash = washOf(g);
  const washable = wash !== 'none' && wash !== 'hand';

  const setWash = (w: Wash) => {
    if (w === 'none') setG({ ...g, maxTemp: null });
    else if (w === 'hand') setG({ ...g, maxTemp: 40, care: 'hand' });
    else setG({ ...g, maxTemp: w, care: g.care === 'hand' ? 'normal' : g.care });
  };

  const setCategory = (category: Category) => {
    const c = CATEGORIES[category];
    setG({ ...g, category, weightKg: c.weightKg, prefTemp: c.prefTemp });
  };

  const save = () => {
    const name = g.name.trim() || CATEGORIES[g.category].label;
    props.onSave({ ...g, name });
  };

  return (
    <section className="screen form">
      <h2>{props.isNew ? 'Новая вещь' : 'Вещь'}</h2>

      <label className="field" htmlFor="garment-name">
        <span>Название</span>
        <input
          id="garment-name"
          value={g.name}
          placeholder={CATEGORIES[g.category].label}
          onChange={(e) => setG({ ...g, name: e.target.value })}
        />
      </label>

      <label className="field" htmlFor="garment-category">
        <span>Категория</span>
        <select id="garment-category" value={g.category} onChange={(e) => setCategory(e.target.value as Category)}>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORIES[c].label}
            </option>
          ))}
        </select>
      </label>

      <p className="hint">Символы — как на ярлыке вещи.</p>

      <Chips<Wash>
        label="Стирка"
        value={wash}
        onChange={setWash}
        options={[
          { value: 'none', label: <><TubIcon crossed /> Не стирать</> },
          { value: 'hand', label: <><TubIcon hand /> Ручная</> },
          ...WASH_TEMPS.map((t) => ({ value: t, label: <><TubIcon text={String(t)} /> {t}°</> })),
        ]}
      />

      {washable && (
        <>
          <Chips<0 | 1 | 2>
            label="Чёрточки под тазиком (бережность)"
            value={barsOf(g.care)}
            onChange={(b) => setG({ ...g, care: BAR_CARE[b] })}
            options={[
              { value: 0, label: <><TubIcon bars={0} /> Нет — обычная</> },
              { value: 1, label: <><TubIcon bars={1} /> Одна — бережная</> },
              { value: 2, label: <><TubIcon bars={2} /> Две — деликатная</> },
            ]}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={g.care === 'wool'}
              onChange={(e) => setG({ ...g, care: e.target.checked ? 'wool' : 'normal' })}
            />
            <span>Шерсть (стирать программой «Шерсть»)</span>
          </label>
        </>
      )}

      {wash !== 'none' && (
        <>
          <Chips<'yes' | 'no'>
            label="Отбеливание"
            value={g.bleach ? 'yes' : 'no'}
            onChange={(v) => setG({ ...g, bleach: v === 'yes' })}
            options={[
              { value: 'yes', label: <><BleachIcon /> Можно</> },
              { value: 'no', label: <><BleachIcon crossed /> Нельзя</> },
            ]}
          />
          <Chips<'yes' | 'no'>
            label="Сушка в машине"
            value={g.tumbleDry ? 'yes' : 'no'}
            onChange={(v) => setG({ ...g, tumbleDry: v === 'yes' })}
            options={[
              { value: 'yes', label: <><DryerIcon /> Можно</> },
              { value: 'no', label: <><DryerIcon crossed /> Нельзя</> },
            ]}
          />
        </>
      )}

      <Chips<ColorGroup>
        label="Цвет"
        value={g.color}
        onChange={(color) => setG({ ...g, color })}
        options={COLORS.map((c) => ({ value: c, label: <><i className={`swatch ${c}`} /> {COLOR_LABEL[c]}</> }))}
      />
      <label className="check">
        <input type="checkbox" checked={g.bleeds} onChange={(e) => setG({ ...g, bleeds: e.target.checked })} />
        <span>Линяет (новая яркая вещь, джинсы)</span>
      </label>

      <NumberField id="garment-weight" label="Вес" suffix="кг" value={g.weightKg} min={0.01} onChange={(weightKg) => setG({ ...g, weightKg })} />

      <label className="field" htmlFor="garment-pref">
        <span>Лучше стирать при</span>
        <select
          id="garment-pref"
          value={g.prefTemp ?? ''}
          onChange={(e) => setG({ ...g, prefTemp: e.target.value === '' ? null : Number(e.target.value) })}
        >
          <option value="">Не важно</option>
          <option value="40">40° и выше</option>
          <option value="60">60° и выше</option>
          <option value="90">90°</option>
        </select>
      </label>

      <div className="actions">
        <button type="button" className="primary" onClick={save}>
          Сохранить
        </button>
        <button type="button" className="quiet" onClick={props.onCancel}>
          Отмена
        </button>
        {!props.isNew && <ConfirmButton label="Удалить вещь" confirmLabel="Точно удалить?" onConfirm={props.onDelete} />}
      </div>
    </section>
  );
}
