import { useState } from 'react';
import { aggiornaImpostazioni } from '../db/db';
import type { Dati, Esercizio, TipoRoutine } from '../dominio/tipi';
import { Carta, Pulsante, numero } from './ui';

export function EditorRoutine({ dati, tipo }: { dati: Dati; tipo: TipoRoutine }) {
  const { routine } = dati.impostazioni;
  const esercizi = routine[tipo];
  const salva = (nuovi: Esercizio[]) => aggiornaImpostazioni({ routine: { ...routine, [tipo]: nuovi } });
  const cambia = (i: number, m: Partial<Esercizio>) => salva(esercizi.map((e, j) => (j === i ? { ...e, ...m } : e)));
  const sposta = (i: number) => {
    const nuovi = [...esercizi];
    [nuovi[i - 1], nuovi[i]] = [nuovi[i], nuovi[i - 1]];
    salva(nuovi);
  };

  return (
    <Carta titolo={tipo === 'cervicale' ? 'Routine cervicale' : 'Routine corpo libero'} icona={tipo} destra="nell’ordine di esecuzione">
      <ol className="flex flex-col gap-3">
        {esercizi.map((e, i) => (
          <li key={e.id} className="rounded-2xl bg-rilievo/40 p-3">
            <input className="w-full text-sm" aria-label="Nome esercizio" maxLength={60} defaultValue={e.nome}
              onBlur={(ev) => ev.target.value.trim() && cambia(i, { nome: ev.target.value.trim() })} />
            <div className="mt-2 flex items-center gap-2">
              <Quantita key={`${e.secondi}-${e.ripetizioni}`} valore={e.secondi ?? e.ripetizioni ?? 10}
                onSalva={(v) => cambia(i, e.secondi ? { secondi: v } : { ripetizioni: v })} />
              <Pulsante className="flex-1" onClick={() => cambia(i, e.secondi ? { secondi: undefined, ripetizioni: 10 } : { secondi: 30, ripetizioni: undefined })}>
                {e.secondi ? 'secondi' : 'ripetizioni'}
              </Pulsante>
              <Pulsante attivo={e.lati} aria-label="Destra e sinistra" onClick={() => cambia(i, { lati: !e.lati })}>Dx/Sx</Pulsante>
              <Pulsante aria-label="Sposta su" disabled={i === 0} onClick={() => sposta(i)}>↑</Pulsante>
              <Pulsante aria-label="Elimina esercizio" onClick={() => confirm(`Eliminare "${e.nome}"?`) && salva(esercizi.filter((_, j) => j !== i))}>✕</Pulsante>
            </div>
          </li>
        ))}
      </ol>
      <Pulsante className="mt-3 w-full" onClick={() => salva([...esercizi, { id: String(Date.now()), nome: 'Nuovo esercizio', secondi: 30, lati: false }])}>
        Aggiungi esercizio
      </Pulsante>
    </Carta>
  );
}

function Quantita({ valore, onSalva }: { valore: number; onSalva: (v: number) => void }) {
  const [testo, setTesto] = useState(String(valore));
  return (
    <input inputMode="numeric" className="w-16 flex-none text-center text-sm" aria-label="Durata o ripetizioni" value={testo}
      onChange={(e) => setTesto(e.target.value)}
      onBlur={() => {
        const v = Math.round(numero(testo) ?? 0);
        if (v >= 1) onSalva(v);
        else setTesto(String(valore));
      }} />
  );
}
