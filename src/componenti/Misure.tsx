import { useState } from 'react';
import { db } from '../db/db';
import { lunedi, oggiLogico } from '../dominio/date';
import type { Misura } from '../dominio/tipi';
import { Carta, Pulsante, numero } from './ui';

export function Misure({ misure, promemoria, esercizi }: { misure: Misura[]; promemoria?: boolean; esercizi: string[] }) {
  const oggi = oggiLogico();
  const attuale = misure.find((m) => m.settimana === lunedi(oggi));
  const [peso, setPeso] = useState(attuale?.pesoKg?.toString() ?? '');
  const [vita, setVita] = useState(attuale?.vitaCm?.toString() ?? '');
  const [salvato, setSalvato] = useState(false);
  const [record, setRecord] = useState<Record<string, string>>(
    () => Object.fromEntries(Object.entries(attuale?.record ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const massimi = () =>
    Object.fromEntries(
      Object.entries({ ...attuale?.record, ...Object.fromEntries(esercizi.map((e) => [e, numero(record[e] ?? '')])) })
        .filter(([, v]) => v !== undefined),
    ) as Record<string, number>;
  const vuoto = numero(peso) === undefined && numero(vita) === undefined && esercizi.every((e) => numero(record[e] ?? '') === undefined);

  const salva = async () => {
    await db.misure.put({ settimana: lunedi(oggi), data: oggi, pesoKg: numero(peso), vitaCm: numero(vita), record: massimi() });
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
      </div>
      {esercizi.length > 0 && (
        <>
          <p className="mt-3 mb-1 text-sm text-tenue">Massimo di ripetizioni consecutive</p>
          <div className="grid grid-cols-2 gap-2">
            {esercizi.map((e) => (
              <label key={e} className="flex min-w-0 flex-col gap-1 text-sm text-tenue">
                {e}
                <input inputMode="numeric" value={record[e] ?? ''}
                  onChange={(ev) => { setRecord({ ...record, [e]: ev.target.value }); setSalvato(false); }} />
              </label>
            ))}
          </div>
        </>
      )}
      <Pulsante className="mt-3 w-full" disabled={vuoto} onClick={salva}>
        {salvato ? 'Salvato ✓' : 'Salva'}
      </Pulsante>
    </Carta>
  );
}
