import { useState } from 'react';
import { Grafico } from '../componenti/grafici';
import { Misure } from '../componenti/Misure';
import { Carta, Scelte, Titolo } from '../componenti/ui';
import { scoperte, SOGLIE } from '../dominio/coach/scoperte';
import { aggiungiGiorni, lunedi, oggiLogico } from '../dominio/date';
import { creaContesto } from '../dominio/punteggio';
import { regoleAl } from '../dominio/regole';
import { media, percentualePiena, serie } from '../dominio/statistiche';
import { sessioniSettimana } from '../dominio/streak';
import type { Dati } from '../dominio/tipi';

export function Statistiche({ dati }: { dati: Dati }) {
  const [giorni, setGiorni] = useState(7);
  const oggi = oggiLogico();
  const c = creaContesto(dati.giorni, dati.regole, dati.vacanze);
  const r = regoleAl(oggi, dati.regole);
  const { nomi } = dati.impostazioni;
  const s = serie(oggi, giorni, c);
  type Chiave = Exclude<keyof (typeof s)[number], 'data'>;
  const punti = (chiave: Chiave) => s.map((x) => ({ data: x.data, valore: x[chiave] }));

  const settimane: string[] = [];
  for (let d = lunedi(s[0].data); d <= oggi; d = aggiungiGiorni(d, 7)) settimane.push(d);
  const misure = dati.misure.filter((m) => m.data >= s[0].data).sort((a, b) => a.data.localeCompare(b.data));

  const scrivi = (v: number | null, suffisso = '') =>
    v === null ? '–' : `${(Math.round(v * 10) / 10).toLocaleString('it-IT')}${suffisso}`;
  const riepilogo: [string, string][] = [
    ['Punteggio medio', scrivi(media(s.map((x) => x.punteggio)))],
    ['Sonno medio', scrivi(media(s.map((x) => x.oreSonno)), ' h')],
    ['Schermo medio', scrivi(media(s.map((x) => x.schermo)), ' min')],
    ['Dieta rispettata', scrivi(percentualePiena(s.map((x) => x.dieta)), '%')],
  ];

  const trovate = scoperte(c, dati.focus);
  const focusDi = (inizio: string, fine: string) => dati.focus.filter((x) => x.data >= inizio && x.data <= fine);
  const minuti = (inizio: string, fine: string) => focusDi(inizio, fine).reduce((a, x) => a + x.minuti, 0);
  const registrati = dati.giorni.filter((g) => g.checkin).length;

  return (
    <>
      <Titolo>Statistiche</Titolo>
      <Scelte colonne={3} valore={giorni} onScelta={setGiorni} opzioni={[[7, '7 giorni'], [30, '30 giorni'], [90, '90 giorni']]} />
      <div className="grid grid-cols-2 gap-2">
        {riepilogo.map(([etichetta, valore]) => (
          <Carta key={etichetta}>
            <p className="text-sm text-tenue">{etichetta}</p>
            <p className="text-2xl font-bold">{valore}</p>
          </Carta>
        ))}
      </div>

      <Carta titolo="Cosa ho scoperto" icona="scintilla" destra="su tutti i dati">
        {trovate.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {trovate.map((x) => <li key={x.id} className="rounded-2xl bg-rilievo p-3 text-sm">{x.testo}</li>)}
          </ul>
        ) : (
          <p className="text-sm text-tenue">
            {registrati < SOGLIE.giorniMinimi
              ? `Servono almeno ${SOGLIE.giorniMinimi} giorni di check-in: ne hai ${registrati}.`
              : 'Per ora nessuna differenza netta tra i tuoi giorni. Continua a registrare.'}
          </p>
        )}
      </Carta>

      <Grafico titolo="Punteggio" dati={punti('punteggio')} dominio={[0, 100]} />
      {r.attive.sonno && (
        <>
          <Grafico titolo="Ore di sonno" colore="var(--color-sonno)" dati={punti('oreSonno')} tipo="barre" riferimento={r.oreSonno} unita=" h" nota={`obiettivo ${r.oreSonno.toLocaleString('it-IT')} h`} />
          <Grafico titolo="Punti sonno" colore="var(--color-sonno)" dati={punti('puntiSonno')} dominio={[0, 100]} nota="orario + ore" />
        </>
      )}
      {r.attive.dieta && <Grafico titolo={nomi.dieta} colore="var(--color-dieta)" dati={punti('dieta')} tipo="barre" dominio={[0, 100]} />}
      {(['corpo', 'calcio'] as const).filter((a) => r.attive[a]).map((a) => (
        <Grafico key={a} titolo={nomi[a]} colore={`var(--color-${a})`} tipo="barre" nota="sessioni a settimana"
          riferimento={a === 'corpo' ? r.corpoSettimana : r.calcioMin}
          dati={settimane.map((d) => ({ data: d, valore: sessioniSettimana(a, d, c) }))} />
      ))}
      {r.attive.cervicale && <Grafico titolo={nomi.cervicale} colore="var(--color-cervicale)" dati={punti('cervicale')} tipo="barre" dominio={[0, 100]} nota="100 = fatto" />}
      {r.attive.schermo && <Grafico titolo="Tempo schermo" colore="var(--color-schermo)" dati={punti('schermo')} tipo="barre" riferimento={r.maxSchermo} unita=" min" nota={`limite ${r.maxSchermo} min`} />}
      {r.attive.produttivita && <Grafico titolo="Priorità completate" colore="var(--color-produttivita)" dati={punti('priorita')} tipo="barre" dominio={[0, 3]} />}
      {r.attive.energia && <Grafico titolo={nomi.energia} colore="var(--color-energia)" dati={punti('energia')} dominio={[1, 5]} />}
      <Grafico titolo="Sessioni focus al giorno" tipo="barre" dati={s.map((x) => ({ data: x.data, valore: focusDi(x.data, x.data).length }))} />
      <Grafico titolo="Minuti di focus al giorno" tipo="barre" unita=" min" dati={s.map((x) => ({ data: x.data, valore: minuti(x.data, x.data) }))} />
      <Grafico titolo="Sessioni focus a settimana" tipo="barre" dati={settimane.map((d) => ({ data: d, valore: focusDi(d, aggiungiGiorni(d, 6)).length }))} />
      <Grafico titolo="Minuti di focus a settimana" tipo="barre" unita=" min" dati={settimane.map((d) => ({ data: d, valore: minuti(d, aggiungiGiorni(d, 6)) }))} />
      <Grafico titolo="Peso" unita=" kg" dominio={['auto', 'auto']} dati={misure.map((m) => ({ data: m.data, valore: m.pesoKg ?? null }))} />
      <Grafico titolo="Girovita" unita=" cm" dominio={['auto', 'auto']} dati={misure.map((m) => ({ data: m.data, valore: m.vitaCm ?? null }))} />
      {dati.impostazioni.eserciziRecord.map((e) => (
        <Grafico key={e} titolo={`Record ${e}`} colore="var(--color-corpo)" nota="massimo consecutivo"
          dati={misure.map((m) => ({ data: m.data, valore: m.record?.[e] ?? null }))} />
      ))}
      <Misure misure={dati.misure} esercizi={dati.impostazioni.eserciziRecord} />
    </>
  );
}
