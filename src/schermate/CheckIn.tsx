import { useState } from 'react';
import { Icona } from '../componenti/Icona';
import { Carta, Pulsante, Scelte, numero } from '../componenti/ui';
import { salvaGiorno } from '../db/db';
import { aggiungiGiorni, formatta, oggiLogico } from '../dominio/date';
import { inPausa, regoleAl } from '../dominio/regole';
import { sfidaAttiva } from '../dominio/gioco/sfide';
import { limiteLetto } from '../dominio/sonno';
import type { Allenamento, AreaId, Dati, Giorno } from '../dominio/tipi';

const ORARI = ['22:30', '23:00', '23:30', '00:00', '00:30', '01:00'];

export function CheckIn({ dati }: { dati: Dati }) {
  const oggi = oggiLogico();
  const [data, setData] = useState(oggi);
  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <Pulsante aria-label="Giorno precedente" onClick={() => setData(aggiungiGiorni(data, -1))}><Icona nome="indietro" /></Pulsante>
        <label className="flex min-w-0 flex-col items-center gap-1">
          <span className="text-lg font-bold first-letter:uppercase">
            {formatta(data, { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <input type="date" className="text-sm" value={data} max={oggi}
            onChange={(e) => e.target.value && e.target.value <= oggi && setData(e.target.value)} />
        </label>
        <Pulsante aria-label="Giorno successivo" disabled={data >= oggi} onClick={() => setData(aggiungiGiorni(data, 1))}><Icona nome="freccia" /></Pulsante>
      </header>
      {/* key: il modulo si ricarica quando cambia giorno */}
      <Modulo key={data} data={data} dati={dati} />
    </>
  );
}

function Modulo({ data, dati }: { data: string; dati: Dati }) {
  const r = regoleAl(data, dati.regole);
  const { nomi } = dati.impostazioni;
  const salvato = dati.giorni.find((x) => x.data === data);
  const ieri = dati.giorni.find((x) => x.data === aggiungiGiorni(data, -1));

  const [g, setG] = useState<Giorno>(() => ({
    ...salvato,
    data,
    // precompilati solo orario e ore di sonno, e solo al primo check-in del giorno
    aLetto: salvato?.checkin ? salvato.aLetto : ieri?.aLetto,
    oreSonno: salvato?.checkin ? salvato.oreSonno : (ieri?.oreSonno ?? r.oreSonno),
  }));
  const [schermo, setSchermo] = useState(salvato?.minutiSchermo?.toString() ?? '');
  const imposta = (m: Partial<Giorno>) => setG((x) => ({ ...x, ...m }));
  const attiva = (a: AreaId) => r.attive[a];
  const pausa = (a: AreaId) => (inPausa(a, data, dati.vacanze) ? 'in pausa' : undefined);
  const sfida = sfidaAttiva(data, dati.sfide);
  const priorita = g.priorita?.filter((p) => p.trim()) ?? [];

  const cambiaAllenamento = (a: Allenamento) => {
    const attuali = g.allenamento ?? [];
    imposta({ allenamento: attuali.includes(a) ? attuali.filter((x) => x !== a) : [...attuali, a] });
  };

  const salva = async () => {
    await salvaGiorno(data, {
      aLetto: g.aLetto,
      oreSonno: attiva('sonno') ? g.oreSonno : salvato?.oreSonno,
      dieta: g.dieta,
      allenamento: g.allenamento,
      cervicale: g.cervicale,
      minutiSchermo: numero(schermo),
      prioritaCompletate: g.prioritaCompletate,
      energia: g.energia,
      sfida: g.sfida,
      checkin: new Date().toISOString(),
    });
    location.hash = '#/';
  };

  const domande = [
    attiva('sonno') && !pausa('sonno') && !!g.aLetto,
    attiva('dieta') && !pausa('dieta') && !!g.dieta,
    attiva('corpo') || attiva('calcio') ? !!g.allenamento : null,
    attiva('cervicale') && !pausa('cervicale') && g.cervicale !== undefined,
    attiva('schermo') && !pausa('schermo') && numero(schermo) !== undefined,
    attiva('energia') && !!g.energia,
  ];
  // contano solo le domande visibili: le altre valgono null
  const attive = [
    attiva('sonno') && !pausa('sonno'),
    attiva('dieta') && !pausa('dieta'),
    attiva('corpo') || attiva('calcio'),
    attiva('cervicale') && !pausa('cervicale'),
    attiva('schermo') && !pausa('schermo'),
    attiva('energia'),
  ];
  const totale = attive.filter(Boolean).length;
  const compilate = domande.filter((x, i) => attive[i] && x).length;
  const mancanti = totale - compilate;

  return (
    <>
      <div className="h-1.5 overflow-hidden rounded-full bg-rilievo" role="progressbar" aria-label="Completamento"
        aria-valuenow={compilate} aria-valuemax={totale}>
        <div className="sfumatura h-full transition-[width] duration-300" style={{ width: `${(100 * compilate) / Math.max(totale, 1)}%` }} />
      </div>

      {attiva('sonno') && (
        <>
          <Carta titolo="Ieri sera a letto alle" icona="sonno" destra={pausa('sonno') ?? `limite ${limiteLetto(ieri, r)}`}>
            <Scelte colonne={3} valore={g.aLetto} onScelta={(aLetto) => imposta({ aLetto })}
              opzioni={ORARI.map((o) => [o, o === '01:00' ? '01:00+' : o])} />
            <label className="mt-2 flex items-center justify-between text-sm text-tenue">
              Altro orario
              <input type="time" value={g.aLetto ?? ''} onChange={(e) => imposta({ aLetto: e.target.value || undefined })} />
            </label>
          </Carta>
          <Carta titolo="Ore dormite" icona="sonno" destra={`${(g.oreSonno ?? r.oreSonno).toLocaleString('it-IT')} h`}>
            <input type="range" min={4} max={10} step={0.5} className="h-8 w-full" aria-label="Ore dormite"
              value={g.oreSonno ?? r.oreSonno} onChange={(e) => imposta({ oreSonno: Number(e.target.value) })} />
          </Carta>
        </>
      )}

      {attiva('dieta') && (
        <Carta titolo={nomi.dieta} icona="dieta" destra={pausa('dieta')}>
          <Scelte colonne={2} valore={g.dieta} onScelta={(dieta) => imposta({ dieta })}
            opzioni={[['ok', '✅ Rispettato'], ['parziale', '🟡 Parziale'], ['no', '❌ No'], ['libero', '🍕 Pasto libero']]} />
        </Carta>
      )}

      {(attiva('corpo') || attiva('calcio')) && (
        <Carta titolo="Allenamento di oggi" icona="corpo">
          <div className="grid grid-cols-3 gap-2">
            {(['corpo', 'calcio'] as const).filter(attiva).map((a) => (
              <Pulsante key={a} attivo={g.allenamento?.includes(a)} onClick={() => cambiaAllenamento(a)}>{nomi[a]}</Pulsante>
            ))}
            <Pulsante attivo={g.allenamento?.length === 0} onClick={() => imposta({ allenamento: [] })}>Nessuno</Pulsante>
          </div>
        </Carta>
      )}

      {attiva('cervicale') && (
        <Carta titolo={nomi.cervicale} icona="cervicale" destra={pausa('cervicale')}>
          <Scelte colonne={2} valore={g.cervicale} onScelta={(cervicale) => imposta({ cervicale })}
            opzioni={[[true, 'Sì'], [false, 'No']]} />
        </Carta>
      )}

      {attiva('schermo') && (
        <Carta titolo="Minuti di schermo" icona="schermo" destra={pausa('schermo') ?? `limite ${r.maxSchermo}`}>
          <input type="text" inputMode="numeric" pattern="[0-9]*" className="w-full text-2xl" placeholder="es. 150"
            aria-label="Minuti di schermo" value={schermo}
            onChange={(e) => setSchermo(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </Carta>
      )}

      {attiva('produttivita') && (
        <Carta titolo="Priorità completate" icona="produttivita" destra={pausa('produttivita')}>
          {priorita.length > 0 && (
            <ol className="mb-3 list-inside list-decimal text-sm text-tenue">
              {priorita.map((p, i) => <li key={i}>{p}</li>)}
            </ol>
          )}
          <Scelte colonne={4} valore={g.prioritaCompletate} onScelta={(prioritaCompletate) => imposta({ prioritaCompletate })}
            opzioni={[[0, '0'], [1, '1'], [2, '2'], [3, '3']]} />
        </Carta>
      )}

      {attiva('energia') && (
        <Carta titolo={nomi.energia} icona="energia">
          <Scelte colonne={5} valore={g.energia} onScelta={(energia) => imposta({ energia })}
            opzioni={[[1, '😫 1'], [2, '😕 2'], [3, '😐 3'], [4, '🙂 4'], [5, '🤩 5']]} />
        </Carta>
      )}

      {sfida?.domanda && (
        <Carta titolo={sfida.domanda} icona="coppa" destra="sfida">
          <Scelte colonne={2} valore={g.sfida} onScelta={(v) => imposta({ sfida: v })} opzioni={[[true, 'Sì'], [false, 'No']]} />
        </Carta>
      )}

      <button type="button" onClick={salva} className="sfumatura sticky bottom-24 rounded-2xl py-4 text-lg font-semibold text-white shadow-xl transition active:scale-95">
        Salva check-in
        {mancanti > 0 && <span className="text-sm font-normal"> · {mancanti} da compilare</span>}
      </button>
    </>
  );
}
