import { useState } from 'react';
import { Grafico } from '../componenti/grafici';
import { Misure } from '../componenti/Misure';
import { Carta, Scelte } from '../componenti/ui';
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

  return (
    <>
      <h1 className="text-2xl font-bold">Statistiche</h1>
      <Scelte colonne={3} valore={giorni} onScelta={setGiorni} opzioni={[[7, '7 giorni'], [30, '30 giorni'], [90, '90 giorni']]} />
      <div className="grid grid-cols-2 gap-2">
        {riepilogo.map(([etichetta, valore]) => (
          <Carta key={etichetta}>
            <p className="text-sm text-tenue">{etichetta}</p>
            <p className="text-2xl font-bold">{valore}</p>
          </Carta>
        ))}
      </div>

      <Grafico titolo="Punteggio" dati={punti('punteggio')} dominio={[0, 100]} />
      {r.attive.sonno && (
        <>
          <Grafico titolo="Ore di sonno" dati={punti('oreSonno')} tipo="barre" riferimento={r.oreSonno} unita=" h" nota={`obiettivo ${r.oreSonno.toLocaleString('it-IT')} h`} />
          <Grafico titolo="Punti sonno" dati={punti('puntiSonno')} dominio={[0, 100]} nota="orario + ore" />
        </>
      )}
      {r.attive.dieta && <Grafico titolo={nomi.dieta} dati={punti('dieta')} tipo="barre" dominio={[0, 100]} />}
      {(['corpo', 'calcio'] as const).filter((a) => r.attive[a]).map((a) => (
        <Grafico key={a} titolo={nomi[a]} tipo="barre" nota="sessioni a settimana"
          riferimento={a === 'corpo' ? r.corpoSettimana : r.calcioMin}
          dati={settimane.map((d) => ({ data: d, valore: sessioniSettimana(a, d, c) }))} />
      ))}
      {r.attive.cervicale && <Grafico titolo={nomi.cervicale} dati={punti('cervicale')} tipo="barre" dominio={[0, 100]} nota="100 = fatto" />}
      {r.attive.schermo && <Grafico titolo="Tempo schermo" dati={punti('schermo')} tipo="barre" riferimento={r.maxSchermo} unita=" min" nota={`limite ${r.maxSchermo} min`} />}
      {r.attive.produttivita && <Grafico titolo="Priorità completate" dati={punti('priorita')} tipo="barre" dominio={[0, 3]} />}
      {r.attive.energia && <Grafico titolo={nomi.energia} dati={punti('energia')} dominio={[1, 5]} />}
      <Grafico titolo="Peso" unita=" kg" dominio={['auto', 'auto']} dati={misure.map((m) => ({ data: m.data, valore: m.pesoKg ?? null }))} />
      <Grafico titolo="Girovita" unita=" cm" dominio={['auto', 'auto']} dati={misure.map((m) => ({ data: m.data, valore: m.vitaCm ?? null }))} />
      <Misure misure={dati.misure} />
    </>
  );
}
