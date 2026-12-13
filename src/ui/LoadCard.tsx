import { programLimitKg, formatKg } from '../core/rules';
import type { Garment, Load, Machine } from '../core/types';
import { tailShortfallKg } from './wash';

interface Props {
  load: Load;
  index: number;
  byId: Map<string, Garment>;
  machine: Machine;
  keptTail: boolean;
  onWashed: () => void;
  onPostpone: () => void;
  onKeep: () => void;
}

function names(ids: string[], byId: Map<string, Garment>): string {
  return ids.map((id) => byId.get(id)?.name ?? '—').join(', ');
}

export function LoadCard({ load, index, byId, machine, keptTail, onWashed, onPostpone, onKeep }: Props) {
  const program = machine.programs.find((p) => p.id === load.programId);
  const limit = program ? programLimitKg(program, machine) : load.weightKg / load.fill;
  const percent = Math.min(100, Math.round(load.fill * 100));
  const shortfall = tailShortfallKg(load, machine);
  const hasDryer = machine.dryer !== 'none';

  return (
    <article className={`load${load.urgent ? ' urgent' : ''}`} aria-labelledby={`${load.id}-title`}>
      <header>
        <p className="load-no">
          Партия {index + 1}
          {load.urgent && <em className="badge">Срочно</em>}
        </p>
        <h3 id={`${load.id}-title`}>
          <span className="temp">{load.temp}°</span> {load.programName}
        </h3>
        <p className={load.bleach ? 'bleach yes' : 'bleach no'}>
          {load.bleach ? 'Отбеливатель можно' : 'Без отбеливателя'}
        </p>
      </header>

      <div className="fill" aria-hidden="true">
        <i style={{ width: `${percent}%` }} />
      </div>
      <p className="muted">
        {formatKg(load.weightKg)} из {formatKg(limit)} кг · загрузка {percent}%
      </p>

      <ul className="items">
        {load.garmentIds.map((id) => (
          <li key={id}>{byId.get(id)?.name ?? '—'}</li>
        ))}
      </ul>

      {load.notes.length > 0 && (
        <ul className="notes">
          {load.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {load.steamHint && <p className="hint-line">Можно добавить паровую гигиену</p>}

      <div className="dry">
        {hasDryer && load.dry.tumble.length > 0 && (
          <p>
            <strong>В сушилку:</strong> {names(load.dry.tumble, byId)}
          </p>
        )}
        {load.dry.line.length > 0 && (
          <p>
            <strong>На верёвку:</strong> {names(load.dry.line, byId)}
          </p>
        )}
        {load.dry.splitDryer && (
          <p className="warn">В сушилку всё сразу не поместится — сушите в два захода.</p>
        )}
      </div>

      {load.tail && !keptTail && (
        <div className="tail">
          <p>
            <strong>Это почти пустая партия.</strong>
            {shortfall > 0 && ` Не хватает ~${formatKg(shortfall)} кг до нормальной загрузки.`}
          </p>
          <div className="actions">
            <button type="button" className="quiet" onClick={onKeep}>
              Стирать сейчас
            </button>
            <button type="button" className="quiet" onClick={onPostpone}>
              Отложить
            </button>
          </div>
        </div>
      )}

      <button type="button" className="primary wide" onClick={onWashed}>
        Постирано
      </button>
    </article>
  );
}
