import { useState, type ChangeEvent } from 'react';
import { CARE_LABEL } from '../core/catalog';
import { formatKg } from '../core/rules';
import type { CareLevel, Machine, Program } from '../core/types';
import { exportState, importState, newId, type AppState } from '../state/store';
import { Chips, ConfirmButton, NumberField } from './controls';
import { itemsWord } from './format';

interface Props {
  state: AppState;
  setState: (s: AppState) => void;
}

const TEMP_CHIPS = [20, 30, 40, 50, 60, 90];
const CARE_LEVELS: CareLevel[] = ['normal', 'gentle', 'delicate', 'wool', 'hand'];
const DRYERS: { value: Machine['dryer']; label: string }[] = [
  { value: 'none', label: 'Нет' },
  { value: 'separate', label: 'Отдельная сушилка' },
  { value: 'combo', label: 'Машина 2-в-1' },
];

function ProgramForm(props: { program: Program; isNew: boolean; onSave: (p: Program) => void; onCancel: () => void }) {
  const [p, setP] = useState(props.program);
  const [error, setError] = useState('');

  const toggleTemp = (t: number) =>
    setP({ ...p, temps: p.temps.includes(t) ? p.temps.filter((x) => x !== t) : [...p.temps, t].sort((a, b) => a - b) });

  const save = () => {
    if (!p.name.trim()) return setError('Введите название — как на машине.');
    if (p.temps.length === 0) return setError('Отметьте хотя бы одну температуру.');
    props.onSave({ ...p, name: p.name.trim() });
  };

  return (
    <section className="screen form">
      <h2>{props.isNew ? 'Новая программа' : 'Программа'}</h2>
      <label className="field" htmlFor="program-name">
        <span>Название, как на машине</span>
        <input id="program-name" value={p.name} placeholder="Например, Смешанные ткани" onChange={(e) => setP({ ...p, name: e.target.value })} />
      </label>

      <fieldset className="chips">
        <legend>Температуры</legend>
        <div>
          {TEMP_CHIPS.map((t) => (
            <button type="button" key={t} aria-pressed={p.temps.includes(t)} onClick={() => toggleTemp(t)}>
              {t}°
            </button>
          ))}
        </div>
      </fieldset>

      <NumberField id="program-load" label="Максимальная загрузка" suffix="кг" value={p.maxLoadKg} min={0.1} onChange={(maxLoadKg) => setP({ ...p, maxLoadKg })} />

      <Chips<CareLevel>
        label="Для каких вещей"
        value={p.care}
        onChange={(care) => setP({ ...p, care })}
        options={CARE_LEVELS.map((c) => ({ value: c, label: CARE_LABEL[c] }))}
      />

      <label className="check">
        <input type="checkbox" checked={p.hygieneSteam} onChange={(e) => setP({ ...p, hygieneSteam: e.target.checked })} />
        <span>Есть паровая гигиена</span>
      </label>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="primary" onClick={save}>
          Сохранить
        </button>
        <button type="button" className="quiet" onClick={props.onCancel}>
          Отмена
        </button>
      </div>
    </section>
  );
}

function Backup({ state, setState }: Props) {
  const [message, setMessage] = useState('');
  const [pasted, setPasted] = useState('');
  const [pending, setPending] = useState<AppState | null>(null);
  const json = exportState(state);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setMessage('Копия в буфере обмена — вставьте её в заметку или файл.');
    } catch {
      setMessage('Не получилось скопировать автоматически: откройте «Текст копии» и скопируйте вручную.');
    }
  };

  const check = (raw: string) => {
    try {
      setPending(importState(raw));
      setMessage('');
    } catch (e) {
      setPending(null);
      setMessage((e as Error).message);
    }
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) file.text().then(check, () => setMessage('Не удалось прочитать файл.'));
  };

  return (
    <div className="backup">
      <h3>Резервная копия</h3>
      <p className="muted">Данные хранятся только в этом браузере. Копия нужна, чтобы перенести их или не потерять.</p>
      <div className="actions">
        <button type="button" onClick={copy}>
          Скопировать копию
        </button>
        <label className="button file">
          Загрузить копию
          <input type="file" accept=".json,.txt,application/json,text/plain" onChange={onFile} />
        </label>
      </div>
      <details>
        <summary>Текст копии</summary>
        <textarea id="backup-text" readOnly rows={6} value={json} onFocus={(e) => e.target.select()} />
      </details>
      <details>
        <summary>Вставить копию текстом</summary>
        <textarea id="restore-text" rows={4} value={pasted} placeholder="Вставьте сюда текст копии" onChange={(e) => setPasted(e.target.value)} />
        <button type="button" disabled={!pasted.trim()} onClick={() => check(pasted)}>
          Проверить копию
        </button>
      </details>
      {pending && (
        <div className="notice">
          <p>
            В копии {pending.garments.length} {itemsWord(pending.garments.length)} и машина «{pending.machine.name}». Текущие данные будут заменены.
          </p>
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => {
                setState(pending);
                setPending(null);
                setPasted('');
                setMessage('Данные восстановлены из копии.');
              }}
            >
              Заменить данные
            </button>
            <button type="button" className="quiet" onClick={() => setPending(null)}>
              Отмена
            </button>
          </div>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export function MachineScreen({ state, setState }: Props) {
  const [editing, setEditing] = useState<{ program: Program; isNew: boolean } | null>(null);
  const m = state.machine;
  const setMachine = (patch: Partial<Machine>) => setState({ ...state, machine: { ...m, ...patch } });

  if (editing) {
    return (
      <ProgramForm
        program={editing.program}
        isNew={editing.isNew}
        onCancel={() => setEditing(null)}
        onSave={(p) => {
          const exists = m.programs.some((x) => x.id === p.id);
          setMachine({ programs: exists ? m.programs.map((x) => (x.id === p.id ? p : x)) : [...m.programs, p] });
          setEditing(null);
        }}
      />
    );
  }

  const newProgram = (): Program => ({
    id: newId(),
    name: '',
    temps: [30, 40],
    maxLoadKg: m.capacityKg,
    care: 'normal',
    hygieneSteam: false,
  });

  return (
    <section className="screen">
      <label className="field" htmlFor="machine-name">
        <span>Название машины</span>
        <input id="machine-name" value={m.name} onChange={(e) => setMachine({ name: e.target.value })} />
      </label>
      <NumberField id="machine-capacity" label="Вместимость" suffix="кг" value={m.capacityKg} min={1} onChange={(capacityKg) => setMachine({ capacityKg })} />
      <Chips<Machine['dryer']>
        label="Сушка"
        value={m.dryer}
        onChange={(dryer) =>
          setMachine({ dryer, dryerMaxKg: m.dryerMaxKg > 0 ? m.dryerMaxKg : Math.round(m.capacityKg * 0.6) })
        }
        options={DRYERS}
      />
      {m.dryer !== 'none' && (
        <NumberField id="dryer-max" label="Сушка берёт не больше" suffix="кг" value={m.dryerMaxKg} min={0.5} onChange={(dryerMaxKg) => setMachine({ dryerMaxKg })} />
      )}

      <h3>Программы</h3>
      {m.programs.length === 0 && <p className="error">Без программ партии не собрать — добавьте хотя бы одну.</p>}
      <ul className="programs">
        {m.programs.map((p) => (
          <li key={p.id}>
            <div>
              <strong>{p.name}</strong>
              <span>
                {CARE_LABEL[p.care]} · {p.temps.join(', ')}° · до {formatKg(p.maxLoadKg)} кг
                {p.hygieneSteam ? ' · пар' : ''}
              </span>
            </div>
            <div className="row-actions">
              <button type="button" className="quiet" onClick={() => setEditing({ program: p, isNew: false })}>
                Изменить
              </button>
              <ConfirmButton label="Удалить" confirmLabel="Точно удалить?" onConfirm={() => setMachine({ programs: m.programs.filter((x) => x.id !== p.id) })} />
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="primary wide" onClick={() => setEditing({ program: newProgram(), isNew: true })}>
        + Добавить программу
      </button>

      <Backup state={state} setState={setState} />
    </section>
  );
}
