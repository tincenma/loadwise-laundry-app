import { useState } from 'react';
import { CATEGORIES, COLOR_LABEL } from '../core/catalog';
import { formatKg } from '../core/rules';
import type { ColorGroup, Garment } from '../core/types';
import { newId, toWash, type AppState } from '../state/store';
import { careSummary, itemsWord } from './format';
import { GarmentForm } from './GarmentForm';

interface Props {
  state: AppState;
  setState: (s: AppState) => void;
}

const COLORS: ColorGroup[] = ['white', 'light', 'colored', 'dark'];

function blankGarment(): Garment {
  return {
    id: newId(),
    name: '',
    category: 'tshirt',
    maxTemp: 40,
    care: 'normal',
    bleach: false,
    tumbleDry: true,
    color: 'colored',
    bleeds: false,
    weightKg: CATEGORIES.tshirt.weightKg,
    prefTemp: CATEGORIES.tshirt.prefTemp,
    status: 'clean',
    urgent: false,
  };
}

function sampleGarments(): Garment[] {
  const g = (o: Partial<Garment>): Garment => ({ ...blankGarment(), ...o });
  return [
    g({ name: 'Белая футболка', category: 'tshirt', color: 'white', maxTemp: 60, bleach: true }),
    g({ name: 'Белая майка', category: 'tshirt', color: 'white', maxTemp: 60, bleach: true }),
    g({ name: 'Банное полотенце', category: 'towel', color: 'white', maxTemp: 60, weightKg: 0.5, prefTemp: 60 }),
    g({ name: 'Джинсы', category: 'jeans', color: 'dark', maxTemp: 40, bleeds: true, weightKg: 0.7 }),
    g({ name: 'Чёрная толстовка', category: 'sweater', color: 'dark', maxTemp: 40, weightKg: 0.5 }),
    g({ name: 'Шерстяной свитер', category: 'sweater', color: 'light', maxTemp: 30, care: 'wool', tumbleDry: false, weightKg: 0.5 }),
    g({ name: 'Рубашка в клетку', category: 'shirt', color: 'colored', maxTemp: 40, care: 'gentle', weightKg: 0.25 }),
  ];
}

export function WardrobeScreen({ state, setState }: Props) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ garment: Garment; isNew: boolean } | null>(null);

  if (editing) {
    const close = () => setEditing(null);
    return (
      <GarmentForm
        garment={editing.garment}
        isNew={editing.isNew}
        onCancel={close}
        onSave={(g) => {
          const exists = state.garments.some((x) => x.id === g.id);
          setState({
            ...state,
            garments: exists ? state.garments.map((x) => (x.id === g.id ? g : x)) : [...state.garments, g],
          });
          close();
        }}
        onDelete={() => {
          setState({ ...state, garments: state.garments.filter((x) => x.id !== editing.garment.id) });
          close();
        }}
      />
    );
  }

  const toggle = (g: Garment) =>
    setState({
      ...state,
      garments: state.garments.map((x) =>
        x.id === g.id ? { ...x, status: x.status === 'clean' ? 'basket' : 'clean', urgent: false } : x,
      ),
    });

  const q = query.trim().toLowerCase();
  const visible = state.garments.filter(
    (g) => !q || g.name.toLowerCase().includes(q) || CATEGORIES[g.category].label.toLowerCase().includes(q),
  );
  const basket = toWash(state);
  const basketKg = basket.reduce((sum, g) => sum + g.weightKg, 0);
  const add = () => setEditing({ garment: blankGarment(), isNew: true });

  if (state.garments.length === 0) {
    return (
      <section className="screen empty">
        <h2>Гардероб пуст</h2>
        <p>Добавьте вещи один раз — дальше перед стиркой достаточно отметить, что лежит в корзине.</p>
        <div className="actions">
          <button type="button" className="primary" onClick={add}>
            + Добавить вещь
          </button>
          <button type="button" className="quiet" onClick={() => setState({ ...state, garments: sampleGarments() })}>
            Добавить примеры вещей
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="screen">
      <div className="summary">
        <strong>
          В корзине {basket.length} {itemsWord(basket.length)}
        </strong>
        <span>{formatKg(basketKg)} кг</span>
      </div>

      <label className="field search" htmlFor="wardrobe-search">
        <span>Поиск</span>
        <input id="wardrobe-search" type="search" value={query} placeholder="Название или категория" onChange={(e) => setQuery(e.target.value)} />
      </label>

      {COLORS.map((color) => {
        const items = visible.filter((g) => g.color === color);
        if (items.length === 0) return null;
        return (
          <div className="group" key={color}>
            <h3>
              <i className={`swatch ${color}`} /> {COLOR_LABEL[color]}
            </h3>
            <ul className="garments">
              {items.map((g) => (
                <li key={g.id} className={g.status === 'clean' ? '' : 'in-basket'}>
                  <label className="basket-check">
                    <input type="checkbox" checked={g.status !== 'clean'} onChange={() => toggle(g)} aria-label={`В корзину: ${g.name}`} />
                    <span>В корзину</span>
                  </label>
                  <button type="button" className="row-main" onClick={() => setEditing({ garment: g, isNew: false })}>
                    <strong>{g.name}</strong>
                    <span>
                      {careSummary(g)}
                      {g.status === 'postponed' && <em className="tag">отложена</em>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {visible.length === 0 && <p className="muted">Ничего не найдено.</p>}

      <button type="button" className="primary wide" onClick={add}>
        + Добавить вещь
      </button>
    </section>
  );
}
