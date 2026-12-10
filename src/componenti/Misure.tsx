import { useState } from 'react';
import { db } from '../db/db';
import { lunedi, oggiLogico } from '../dominio/date';
import type { Misura } from '../dominio/tipi';
import { Carta, Pulsante, numero } from './ui';

export function Misure({ misure, promemoria }: { misure: Misura[]; promemoria?: boolean }) {
  const oggi = oggiLogico();
  const attuale = misure.find((m) => m.settimana === lunedi(oggi));
  const [peso, setPeso] = useState(attuale?.pesoKg?.toString() ?? '');
  const [vita, setVita] = useState(attuale?.vitaCm?.toString() ?? '');
  const [salvato, setSalvato] = useState(false);

  const salva = async () => {
    await db.misure.put({ settimana: lunedi(oggi), data: oggi, pesoKg: numero(peso), vitaCm: numero(vita) });
    setSalvato(true);
  };

  return (
    <Carta titolo="Misure della settimana" icona="grafico" destra="facoltative">
      {promemoria && (
        <p className="mb-3 rounded-xl bg-attenzione/15 p-3 text-sm text-attenzione">
          È domenica: non hai ancora inserito peso e vita.
        </p>
      )}
      <div className="flex gap-2">
        {([['Peso (kg)', peso, setPeso], ['Vita (cm)', vita, setVita]] as const).map(([etichetta, v, set]) => (
          <label key={etichetta} className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-tenue">
            {etichetta}
            <input inputMode="decimal" value={v} onChange={(e) => { set(e.target.value); setSalvato(false); }} />
          </label>
        ))}
        <Pulsante className="self-end" disabled={numero(peso) === undefined && numero(vita) === undefined} onClick={salva}>
          {salvato ? '✓' : 'Salva'}
        </Pulsante>
      </div>
    </Carta>
  );
}
