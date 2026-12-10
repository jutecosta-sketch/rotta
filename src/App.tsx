import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { Icona } from './componenti/Icona';
import { Festa } from './componenti/Livello';
import { SorveglianzaTimer } from './componenti/SorveglianzaTimer';
import { leggiTutto, salvaPremi } from './db/db';
import { oggiLogico } from './dominio/date';
import { badgeNuovi } from './dominio/gioco/badge';
import { guadagni } from './dominio/gioco/xp';
import { Bacheca } from './schermate/Bacheca';
import { Focus } from './schermate/Focus';
import { Routine } from './schermate/Routine';
import type { Dati } from './dominio/tipi';
import { CheckIn } from './schermate/CheckIn';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Revisione } from './schermate/Revisione';

// i grafici pesano: si caricano solo quando servono (restano disponibili offline)
const Statistiche = lazy(() => import('./schermate/Statistiche').then((m) => ({ default: m.Statistiche })));

const SCHERMATE = [
  ['#/', 'casa', 'Home', Home],
  ['#/statistiche', 'grafico', 'Statistiche', Statistiche],
  ['#/checkin', 'spunta', 'Check-in', CheckIn],
  ['#/revisione', 'coppa', 'Revisione', Revisione],
  ['#/impostazioni', 'cursori', 'Opzioni', Impostazioni],
] as const;

// schermate raggiunte dalla home, senza voce nella barra
const ALTRE: Partial<Record<string, (p: { dati: Dati }) => React.ReactNode>> = {
  '#/bacheca': Bacheca,
  '#/focus': Focus,
  '#/routine-cervicale': ({ dati }) => <Routine dati={dati} tipo="cervicale" />,
  '#/routine-corpo': ({ dati }) => <Routine dati={dati} tipo="corpo" />,
};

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
  // registra XP e badge maturati (anche quelli del passato)
  useEffect(() => {
    if (!dati) return;
    const oggi = oggiLogico();
    const gia = new Set(dati.xp.map((v) => v.chiave));
    salvaPremi(guadagni(dati, oggi).filter((v) => !gia.has(v.chiave)), badgeNuovi(dati, oggi));
  }, [dati]);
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
  const altra = ALTRE[hash];
  const corrente = SCHERMATE.find(([h]) => h === hash) ?? (altra ? undefined : SCHERMATE[0]);
  const Schermata = altra ?? corrente![3];

  return (
    <>
      <main key={corrente?.[0] ?? hash} className="entra mx-auto flex max-w-md flex-col gap-4 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-32">
        <Suspense fallback={null}>
          <Schermata key={hash} dati={dati} />
        </Suspense>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-bordo bg-carta/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          {SCHERMATE.map(([h, icona, etichetta]) => {
            const qui = corrente?.[0] === h;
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
      <Festa dati={dati} />
      <SorveglianzaTimer timer={dati.impostazioni.timerAttivo} />
    </>
  );
}
