import { useMemo, useState } from 'react';
import { planLoads } from '../core/optimizer';
import { formatKg } from '../core/rules';
import type { Plan } from '../core/types';
import { markWashed, postpone, toWash, type AppState } from '../state/store';
import { careSummary, itemsWord, loadsWord } from './format';
import { LoadCard } from './LoadCard';

interface Props {
  state: AppState;
  setState: (s: AppState) => void;
}

export function WashScreen({ state, setState }: Props) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [washedCount, setWashedCount] = useState(0);
  const basket = toWash(state);
  const basketKg = basket.reduce((sum, g) => sum + g.weightKg, 0);
  const byId = useMemo(() => new Map(state.garments.map((g) => [g.id, g])), [state.garments]);

  const build = () => {
    setPlan(planLoads(toWash(state), state.machine));
    setKept(new Set());
    setWashedCount(0);
  };

  const dropLoad = (id: string) => setPlan((p) => (p ? { ...p, loads: p.loads.filter((l) => l.id !== id) } : p));

  const toggleUrgent = (id: string) => {
    setState({ ...state, garments: state.garments.map((g) => (g.id === id ? { ...g, urgent: !g.urgent } : g)) });
    setPlan(null);
  };

  if (basket.length === 0 && !plan) {
    return (
      <section className="screen empty">
        <h2>Корзина пуста — отметьте вещи в Гардеробе</h2>
        <p>Поставьте галочку «В корзину» у грязных вещей, и здесь появятся партии для стирки.</p>
        <div className="actions">
          <a className="button primary" href="#wardrobe">
            Открыть гардероб
          </a>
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

      {!plan && (
        <>
          <ul className="basket">
            {basket.map((g) => (
              <li key={g.id}>
                <div>
                  <strong>{g.name}</strong>
                  <span>
                    {careSummary(g)}
                    {g.status === 'postponed' && <em className="tag">отложена</em>}
                  </span>
                </div>
                <button type="button" className={g.urgent ? 'urgent-toggle on' : 'urgent-toggle'} aria-pressed={g.urgent} aria-label={`Срочно: ${g.name}`} onClick={() => toggleUrgent(g.id)}>
                  Срочно
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="primary wide big" onClick={build}>
            Собрать партии
          </button>
        </>
      )}

      {plan && (
        <>
          <div className="plan-head">
            <h2>
              {plan.loads.length > 0
                ? `${plan.loads.length} ${loadsWord(plan.loads.length)}`
                : washedCount > 0
                  ? 'Всё постирано'
                  : 'Партий нет'}
            </h2>
            <button type="button" className="quiet" onClick={() => setPlan(null)}>
              Изменить корзину
            </button>
          </div>

          {plan.loads.map((load, i) => (
            <LoadCard
              key={load.id}
              load={load}
              index={i}
              byId={byId}
              machine={state.machine}
              keptTail={kept.has(load.id)}
              onKeep={() => setKept(new Set(kept).add(load.id))}
              onPostpone={() => {
                setState(postpone(state, load.garmentIds));
                dropLoad(load.id);
              }}
              onWashed={() => {
                setState(markWashed(state, load.garmentIds));
                setWashedCount((n) => n + 1);
                dropLoad(load.id);
              }}
            />
          ))}

          {plan.excluded.length > 0 && (
            <div className="excluded">
              <h3>Не попали в партии</h3>
              <ul>
                {plan.excluded.map((e) => (
                  <li key={e.garmentId}>
                    <strong>{byId.get(e.garmentId)?.name ?? '—'}</strong>
                    <span>{e.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
