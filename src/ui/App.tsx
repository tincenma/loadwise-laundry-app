import { useEffect, useState } from 'react';
import { loadState, saveState, type AppState } from '../state/store';
import { MachineScreen } from './MachineScreen';
import { WashScreen } from './WashScreen';
import { WardrobeScreen } from './WardrobeScreen';
import './styles.css';

type Tab = 'wash' | 'wardrobe' | 'machine';

const TABS: { id: Tab; label: string }[] = [
  { id: 'wash', label: 'Стирка' },
  { id: 'wardrobe', label: 'Гардероб' },
  { id: 'machine', label: 'Машина' },
];

/** localStorage, or null where the browser blocks it (reading it can throw in sandboxed frames). */
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function tabFromHash(): Tab {
  const id = window.location.hash.slice(1);
  return TABS.find((t) => t.id === id)?.id ?? 'wash';
}

export function App() {
  const [state, setStateRaw] = useState<AppState>(() => loadState(storage()));
  const [saved, setSaved] = useState(true);
  const [tab, setTab] = useState<Tab>(tabFromHash);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setState = (next: AppState) => {
    setStateRaw(next);
    setSaved(saveState(storage(), next));
  };

  const open = (t: Tab) => {
    setTab(t);
    window.location.hash = t;
  };

  return (
    <div className="app">
      <header>
        <h1>Помощник для стирки</h1>
        <p>{state.machine.name} · {state.machine.programs.length} программ</p>
      </header>

      {!saved && (
        <p className="banner" role="alert">
          Браузер не даёт сохранить данные — после закрытия страницы они пропадут. Сделайте копию на вкладке «Машина».
        </p>
      )}

      <main>
        {tab === 'wash' && <WashScreen state={state} setState={setState} />}
        {tab === 'wardrobe' && <WardrobeScreen state={state} setState={setState} />}
        {tab === 'machine' && <MachineScreen state={state} setState={setState} />}
      </main>

      <nav aria-label="Разделы">
        {TABS.map((t) => (
          <button type="button" key={t.id} aria-current={t.id === tab ? 'page' : undefined} onClick={() => open(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
