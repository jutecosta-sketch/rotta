import { useState } from 'react';
import { Carta, Pulsante, Scelte, Titolo } from '../componenti/ui';
import { salvaRevisione } from '../db/db';
import { proposte } from '../dominio/coach/adattamento';
import { riepilogo, settimanaDaRivedere } from '../dominio/coach/revisione';
import { aggiungiGiorni, formatta, oggiLogico } from '../dominio/date';
import { creaContesto } from '../dominio/punteggio';
import { regoleAl } from '../dominio/regole';
import {
  TUTTE_LE_AREE,
  type AreaFocus,
  type Dati,
  type Impostazioni,
  type ObiettivoAdattabile,
  type Proposta,
  type Revisione as Salvata,
  type Riepilogo,
} from '../dominio/tipi';

const OBIETTIVI: Record<ObiettivoAdattabile, string> = {
  oraLetto: 'A letto entro le',
  maxSchermo: 'Schermo massimo (min)',
  cervicaleGiorni: 'Cervicale, giorni a settimana',
  corpoSettimana: 'Corpo libero a settimana',
};

type Nomi = Impostazioni['nomi'];

const periodo = (settimana: string) =>
  `${formatta(settimana, { day: 'numeric', month: 'short' })} – ${formatta(aggiungiGiorni(settimana, 6), { day: 'numeric', month: 'short' })}`;

export function Revisione({ dati }: { dati: Dati }) {
  const settimana = settimanaDaRivedere(oggiLogico(), new Date().getHours());
  const salvata = dati.revisioni.find((r) => r.settimana === settimana);
  const storico = dati.revisioni.filter((r) => r.settimana !== settimana).sort((a, b) => b.settimana.localeCompare(a.settimana));
  const { nomi } = dati.impostazioni;

  return (
    <>
      <Titolo sotto={settimana ? periodo(settimana) : undefined}>Revisione</Titolo>

      {settimana ? (
        <Corrente key={`${settimana}-${salvata ? 's' : 'n'}`} settimana={settimana} salvata={salvata} dati={dati} />
      ) : (
        <Carta icona="coppa" titolo="Ci vediamo domenica sera">
          <p className="text-sm text-tenue">La revisione si apre la domenica dalle 18 e resta disponibile per tutto lunedì.</p>
        </Carta>
      )}

      {storico.length > 0 && <h2 className="px-1 font-semibold">Storico</h2>}
      {storico.map((r) => (
        <details key={r.settimana} className="rounded-3xl border border-bordo bg-carta p-4">
          <summary className="flex cursor-pointer justify-between text-sm">
            <span className="font-semibold">{periodo(r.settimana)}</span>
            <span className="text-tenue">punteggio {r.riepilogo.punteggio ?? '–'}</span>
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            <Sintesi r={r.riepilogo} nomi={nomi} />
            <p className="text-sm">Focus scelto: <b>{nomi[r.focus]}</b></p>
            <Decisioni revisione={r} />
          </div>
        </details>
      ))}
    </>
  );
}

function Corrente({ settimana, salvata, dati }: { settimana: string; salvata?: Salvata; dati: Dati }) {
  const c = creaContesto(dati.giorni, dati.regole, dati.vacanze);
  const { nomi } = dati.impostazioni;
  const attive = regoleAl(oggiLogico(), dati.regole).attive;
  // una volta confermata resta la fotografia salvata
  const dettagli = salvata?.riepilogo ?? riepilogo(settimana, c, dati.misure);
  const daDecidere = salvata ? [] : proposte(settimana, c, dati.revisioni);

  const [scelto, setScelto] = useState<AreaFocus | undefined>(salvata?.focus);
  const [risposte, setRisposte] = useState<Partial<Record<ObiettivoAdattabile, boolean>>>({});
  const focus = scelto ?? dettagli.debole ?? 'cervicale';
  const complete = daDecidere.every((p) => risposte[p.obiettivo] !== undefined);

  const conferma = () =>
    salvaRevisione(
      {
        settimana,
        salvataIl: new Date().toISOString(),
        focus,
        riepilogo: dettagli,
        decisioni: daDecidere.map((p) => ({ ...p, accettata: risposte[p.obiettivo]! })),
      },
      true,
    );

  return (
    <>
      <Carta>
        <Sintesi r={dettagli} nomi={nomi} />
      </Carta>

      <Carta titolo="Area focus" icona="scintilla" destra="prossima settimana">
        {dettagli.debole && <p className="mb-3 text-sm text-tenue">Proposta: <b className="text-testo">{nomi[dettagli.debole]}</b>, l’area più debole.</p>}
        <Scelte
          colonne={2}
          valore={focus}
          onScelta={(f) => {
            setScelto(f);
            if (salvata) salvaRevisione({ ...salvata, focus: f }, false);
          }}
          opzioni={TUTTE_LE_AREE.filter((a): a is AreaFocus => a !== 'energia' && attive[a]).map((a) => [a, nomi[a]])}
        />
      </Carta>

      {daDecidere.length > 0 && (
        <Carta titolo="Proposte sugli obiettivi" destra="decidi tu">
          <div className="flex flex-col gap-4">
            {daDecidere.map((p) => (
              <div key={p.obiettivo}>
                <TestoProposta p={p} />
                <div className="mt-2">
                  <Scelte colonne={2} valore={risposte[p.obiettivo]} onScelta={(v) => setRisposte({ ...risposte, [p.obiettivo]: v })}
                    opzioni={[[true, 'Accetta'], [false, 'Lascia così']]} />
                </div>
              </div>
            ))}
          </div>
        </Carta>
      )}

      {salvata ? (
        <Carta titolo="Revisione confermata" icona="spunta">
          <Decisioni revisione={salvata} />
          <p className="text-sm text-tenue">Puoi ancora cambiare l’area focus.</p>
        </Carta>
      ) : (
        <Pulsante attivo className="py-4 text-base" disabled={!complete} onClick={conferma}>
          {complete ? 'Conferma revisione' : 'Rispondi alle proposte'}
        </Pulsante>
      )}
    </>
  );
}

function TestoProposta({ p }: { p: Proposta }) {
  return (
    <p className="text-sm">
      <b>{OBIETTIVI[p.obiettivo]}: {p.da} → {p.a}</b>
      <br />
      <span className="text-tenue">
        {p.verso === 'alza'
          ? 'Tre settimane quasi piene: sei pronto per un piccolo passo.'
          : 'Tre settimane in salita: un obiettivo più leggero, per ora, aiuta a ripartire.'}
      </span>
    </p>
  );
}

function Decisioni({ revisione }: { revisione: Salvata }) {
  if (revisione.decisioni.length === 0) return null;
  return (
    <ul className="mb-2 flex flex-col gap-1 text-sm">
      {revisione.decisioni.map((d) => (
        <li key={d.obiettivo}>
          {OBIETTIVI[d.obiettivo]}: {d.da} → {d.a} <span className="text-tenue">({d.accettata ? 'accettata' : 'rifiutata'})</span>
        </li>
      ))}
    </ul>
  );
}

function Sintesi({ r, nomi }: { r: Riepilogo; nomi: Nomi }) {
  const differenza = r.punteggio !== null && r.punteggioPrecedente !== null ? r.punteggio - r.punteggioPrecedente : null;
  const numero = (v: number) => v.toLocaleString('it-IT');
  const segno = (v: number) => `${v > 0 ? '+' : ''}${numero(v)}`;

  const misura = (titolo: string, m: Riepilogo['vita'], unita: string, grande: boolean) => (
    <div className={`rounded-2xl bg-rilievo p-3 ${grande ? 'col-span-2' : ''}`}>
      <p className="text-xs text-tenue">{titolo}</p>
      {m ? (
        <p className={grande ? 'text-2xl font-bold' : 'font-semibold'}>
          {numero(m.valore)} {unita}
          {m.delta !== null && <span className="ml-2 text-sm font-medium text-tenue">{segno(m.delta)} {unita}</span>}
        </p>
      ) : (
        <p className="text-sm text-tenue">non inserito</p>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-xs text-tenue">Punteggio medio</p>
        <p className="text-4xl font-bold">
          {r.punteggio ?? '–'}
          {differenza !== null && (
            <span className={`ml-2 text-sm font-medium ${differenza >= 0 ? 'text-bene' : 'text-tenue'}`}>
              {segno(differenza)} sulla settimana prima
            </span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-rilievo p-3">
          <p className="text-xs text-tenue">Area migliore</p>
          <p className="font-semibold">{r.migliore ? nomi[r.migliore] : '–'}</p>
        </div>
        <div className="rounded-2xl bg-rilievo p-3">
          <p className="text-xs text-tenue">Da curare</p>
          <p className="font-semibold">{r.debole ? nomi[r.debole] : '–'}</p>
        </div>
        {misura('Girovita', r.vita, 'cm', true)}
        {misura('Peso', r.peso, 'kg', false)}
      </div>

      {r.obiettivi.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {r.obiettivi.map((o) => (
            <li key={o.area} className="flex justify-between gap-3">
              <span>{o.raggiunto ? '✓' : '○'} {nomi[o.area]}</span>
              <span className={o.raggiunto ? 'text-bene' : 'text-tenue'}>{o.fatto}/{o.su}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
