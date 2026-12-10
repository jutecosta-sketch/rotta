import { useEffect, useState } from 'react';
import { Anello, Carta, Pulsante, Titolo } from '../componenti/ui';
import { db, salvaGiorno } from '../db/db';
import { oggiLogico } from '../dominio/date';
import { passi, segnaRoutine, type Passo } from '../dominio/routine';
import type { Dati, TipoRoutine } from '../dominio/tipi';
import { preparaSuono, suona, useSchermoAcceso, vibra } from '../dispositivo';

const descrivi = (p: Passo) => (p.secondi ? `${p.secondi} secondi` : `${p.ripetizioni} ripetizioni`);

export function Routine({ dati, tipo }: { dati: Dati; tipo: TipoRoutine }) {
  const elenco = passi(dati.impostazioni.routine[tipo]);
  const [indice, setIndice] = useState(-1); // -1 = non iniziata
  const finita = elenco.length > 0 && indice >= elenco.length;
  const inCorso = indice >= 0 && !finita;
  const titolo = tipo === 'cervicale' ? 'Routine cervicale' : 'Routine corpo libero';
  useSchermoAcceso(inCorso);

  const avanti = async () => {
    const prossimo = indice + 1;
    setIndice(prossimo);
    if (prossimo < elenco.length) {
      vibra();
      suona();
      return;
    }
    vibra([200, 100, 400]);
    suona();
    const oggi = oggiLogico();
    await salvaGiorno(oggi, segnaRoutine(tipo, await db.giorni.get(oggi)));
  };

  if (finita) {
    return (
      <Carta>
        <div className="festa py-6 text-center">
          <p className="text-5xl">✓</p>
          <p className="mt-2 text-xl font-bold">Routine completata</p>
          <p className="mt-1 text-sm text-tenue">Già segnata nel check-in di oggi.</p>
        </div>
        <a href="#/" className="sfumatura block rounded-2xl py-3 text-center font-semibold text-white">Torna alla home</a>
      </Carta>
    );
  }

  if (!inCorso) {
    return (
      <>
        <Titolo sotto={`${elenco.length} passi`}>{titolo}</Titolo>
        <Carta>
          {elenco.length === 0 && <p className="text-sm text-tenue">Aggiungi gli esercizi in Opzioni.</p>}
          <ol className="flex flex-col gap-2">
            {elenco.map((p, i) => (
              <li key={i} className="flex justify-between gap-3 text-sm">
                <span>{p.nome}{p.lato && ` (${p.lato})`}</span>
                <span className="text-tenue">{descrivi(p)}</span>
              </li>
            ))}
          </ol>
        </Carta>
        <Pulsante attivo className="py-4 text-lg" disabled={!elenco.length} onClick={() => { preparaSuono(); setIndice(0); }}>
          Inizia
        </Pulsante>
      </>
    );
  }

  const p = elenco[indice];
  return (
    <>
      <Titolo sotto={`Passo ${indice + 1} di ${elenco.length}`}>{titolo}</Titolo>
      <Carta>
        <div className="py-4 text-center">
          <p className="text-2xl font-bold">{p.nome}</p>
          {p.lato && <p className="text-lg text-accento">Lato {p.lato === 'destra' ? 'destro' : 'sinistro'}</p>}
          {p.secondi
            ? <Conto key={indice} secondi={p.secondi} onFine={avanti} />
            : <p className="py-10 text-6xl font-bold">{p.ripetizioni}<span className="block text-sm font-normal text-tenue">ripetizioni</span></p>}
          {elenco[indice + 1] && <p className="text-sm text-tenue">Poi: {elenco[indice + 1].nome}</p>}
        </div>
      </Carta>
      <Pulsante attivo className="py-4 text-lg" onClick={avanti}>{p.secondi ? 'Salta' : 'Fatto'}</Pulsante>
      <Pulsante onClick={() => setIndice(-1)}>Interrompi</Pulsante>
    </>
  );
}

/** Conto alla rovescia basato sull'orologio, con pausa. */
function Conto({ secondi, onFine }: { secondi: number; onFine: () => void }) {
  const [fine, setFine] = useState(() => Date.now() + secondi * 1000);
  const [fermo, setFermo] = useState<number | null>(null); // ms rimasti quando è in pausa
  const [adesso, setAdesso] = useState(Date.now);
  const resto = Math.max(fermo ?? fine - adesso, 0);

  useEffect(() => {
    if (fermo !== null) return;
    const t = setInterval(() => setAdesso(Date.now()), 200);
    return () => clearInterval(t);
  }, [fermo]);
  useEffect(() => {
    if (fermo === null && resto === 0) onFine();
  }, [resto === 0]);

  return (
    <button type="button" className="mx-auto my-4 flex flex-col items-center"
      onClick={() => {
        if (fermo === null) setFermo(resto);
        else {
          setFine(Date.now() + fermo);
          setAdesso(Date.now());
          setFermo(null);
        }
      }}>
      <Anello valore={(100 * resto) / (secondi * 1000)} testo={String(Math.ceil(resto / 1000))} />
      <span className="mt-2 text-xs text-tenue">{fermo === null ? 'Tocca per mettere in pausa' : 'In pausa: tocca per riprendere'}</span>
    </button>
  );
}
