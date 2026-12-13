import { useEffect, useState, type ReactNode } from 'react';
import { formatKg } from '../core/rules';
import { parseNum } from './format';

interface ChipOption<T> {
  value: T;
  label: ReactNode;
}

/** One choice from a row of large buttons. */
export function Chips<T extends string | number>(props: {
  label: string;
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="chips">
      <legend>{props.label}</legend>
      <div>
        {props.options.map((o) => (
          <button
            type="button"
            key={String(o.value)}
            aria-pressed={o.value === props.value}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** A number typed freely ("1," while typing), reported only when it parses to at least `min`. */
export function NumberField(props: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  min?: number;
}) {
  const min = props.min ?? 0;
  const [text, setText] = useState(formatKg(props.value));

  useEffect(() => {
    setText((current) => (parseNum(current) === props.value ? current : formatKg(props.value)));
  }, [props.value]);

  return (
    <label className="field" htmlFor={props.id}>
      <span>{props.label}</span>
      <span className="num">
        <input
          id={props.id}
          inputMode="decimal"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const n = parseNum(e.target.value);
            if (n !== null && n >= min) props.onChange(n);
          }}
        />
        {props.suffix && <em>{props.suffix}</em>}
      </span>
    </label>
  );
}

/** A destructive action that needs a second tap (the viewer blocks confirm()). */
export function ConfirmButton(props: { label: string; confirmLabel: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  if (!armed) {
    return (
      <button type="button" className="quiet danger-text" onClick={() => setArmed(true)}>
        {props.label}
      </button>
    );
  }
  return (
    <span className="confirm">
      <button type="button" className="danger" onClick={props.onConfirm}>
        {props.confirmLabel}
      </button>
      <button type="button" className="quiet" onClick={() => setArmed(false)}>
        Отмена
      </button>
    </span>
  );
}
