import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { leggiTutto } from './db/db';
import { CheckIn } from './schermate/CheckIn';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Statistiche } from './schermate/Statistiche';

const SCHERMATE = [
  ['#/', '🏠', 'Home', Home],
  ['#/checkin', '✅', 'Check-in', CheckIn],
  ['#/statistiche', '📈', 'Statistiche', Statistiche],
  ['#/impostazioni', '⚙️', 'Impostazioni', Impostazioni],
] as const;

const ascolta = (f: () => void) => {
  addEventListener('hashchange', f);
  return () => removeEventListener('hashchange', f);
};

export function App() {
  const hash = useSyncExternalStore(ascolta, () => location.hash || '#/');
  const dati = useLiveQuery(leggiTutto);
  const [, setGiro] = useState(0);
  const tema = dati?.impostazioni.tema;
  const nome = dati?.impostazioni.nomeApp;

  useEffect(() => {
    if (tema) document.documentElement.dataset.tema = tema;
    if (nome) document.title = nome;
  }, [tema, nome]);
  // le graffe servono: scrollTo nei browser recenti restituisce un valore
  useEffect(() => {
    scrollTo(0, 0);
  }, [hash]);
  // Se l'app torna in primo piano il giorno dopo, ridisegna con la data giusta.
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && setGiro((n) => n + 1);
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);

  if (!dati) return null;
  const corrente = SCHERMATE.find(([h]) => h === hash) ?? SCHERMATE[0];
  const Schermata = corrente[3];

  return (
    <>
      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-28">
        <Schermata dati={dati} />
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-rilievo bg-carta pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {SCHERMATE.map(([h, icona, etichetta]) => (
            <a key={h} href={h} aria-current={corrente[0] === h ? 'page' : undefined}
              className={`flex flex-col items-center py-2 text-xs ${corrente[0] === h ? 'text-accento' : 'text-tenue'}`}>
              <span className="text-xl" aria-hidden>{icona}</span>
              {etichetta}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}
