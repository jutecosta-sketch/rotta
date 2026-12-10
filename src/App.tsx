import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Icona } from './componenti/Icona';
import { leggiTutto } from './db/db';
import { CheckIn } from './schermate/CheckIn';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Revisione } from './schermate/Revisione';
import { Statistiche } from './schermate/Statistiche';

const SCHERMATE = [
  ['#/', 'casa', 'Home', Home],
  ['#/statistiche', 'grafico', 'Statistiche', Statistiche],
  ['#/checkin', 'spunta', 'Check-in', CheckIn],
  ['#/revisione', 'coppa', 'Revisione', Revisione],
  ['#/impostazioni', 'cursori', 'Opzioni', Impostazioni],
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
  // Se l'app torna in primo piano più tardi, ridisegna con data e ora giuste.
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
      <main key={corrente[0]} className="entra mx-auto flex max-w-md flex-col gap-4 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-32">
        <Schermata dati={dati} />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-bordo bg-carta/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          {SCHERMATE.map(([h, icona, etichetta]) => {
            const qui = corrente[0] === h;
            const centrale = h === '#/checkin';
            return (
              <a key={h} href={h} aria-current={qui ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${qui ? 'text-testo' : 'text-tenue'}`}>
                {centrale ? (
                  <span className="sfumatura -mt-7 grid size-14 place-items-center rounded-full text-white shadow-lg ring-4 ring-sfondo">
                    <Icona nome={icona} className="size-7" />
                  </span>
                ) : (
                  <span className={`rounded-full px-3 py-1 ${qui ? 'bg-rilievo' : ''}`}><Icona nome={icona} /></span>
                )}
                {etichetta}
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
