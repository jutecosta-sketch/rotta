import { useState } from 'react';
import { Distintivo, Icona } from '../componenti/Icona';
import { CartaSfida } from '../componenti/CartaSfida';
import { BarraLivello } from '../componenti/Livello';
import { Misure } from '../componenti/Misure';
import { Anello, Barra, Carta } from '../componenti/ui';
import { salvaGiorno } from '../db/db';
import { focusDelGiorno } from '../dominio/coach/focus';
import { focusAttivo, settimanaDaRivedere } from '../dominio/coach/revisione';
import { aggiungiGiorni, formatta, giornoSettimana, intervallo, lunedi, oggiLogico } from '../dominio/date';
import { creaContesto, puntiArea, punteggioGiorno } from '../dominio/punteggio';
import { inPausa, regoleAl } from '../dominio/regole';
import { limiteLetto } from '../dominio/sonno';
import { sessioniSettimana, streakGiornaliera, streakSettimanale } from '../dominio/streak';
import { AREE_PUNTEGGIO, AREE_SETTIMANALI, AREE_STREAK_GIORNO, type Dati } from '../dominio/tipi';

export function Home({ dati }: { dati: Dati }) {
  const oggi = oggiLogico();
  const ora = new Date().getHours();
  const ieri = aggiungiGiorni(oggi, -1);
  const c = creaContesto(dati.giorni, dati.regole, dati.vacanze);
  const r = regoleAl(oggi, dati.regole);
  const { nomi, nomeApp, giorniCalcio } = dati.impostazioni;
  const giorno = c.giorni.get(oggi);
  const fatto = !!giorno?.checkin;
  const dataPunteggio = fatto ? oggi : ieri;
  const punteggio = punteggioGiorno(dataPunteggio, c);
  const promemoria = giornoSettimana(oggi) === 6 && !dati.misure.some((m) => m.settimana === lunedi(oggi));
  const cervicaleFatti = intervallo(lunedi(oggi), oggi).filter((d) => puntiArea('cervicale', d, c) === 100).length;
  const focus = focusDelGiorno({ oggi, ora, c, r, giorniCalcio, focus: focusAttivo(oggi, dati.revisioni) });
  const daRivedere = settimanaDaRivedere(oggi, ora);
  const stasera = giorniCalcio.includes(giornoSettimana(oggi))
    ? { ...giorno, data: oggi, allenamento: ['calcio' as const] }
    : giorno;

  return (
    <>
      <header className="px-1">
        <p className="text-sm text-tenue first-letter:uppercase">{formatta(oggi, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-3xl font-bold tracking-tight">{nomeApp}</h1>
      </header>

      {focus && (
        <section className="sfumatura rounded-3xl p-4 text-white shadow-lg">
          <p className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase opacity-90">
            <Icona nome="scintilla" className="size-4" /> Focus di oggi
          </p>
          <p className="text-lg leading-snug font-semibold">{focus.testo}</p>
        </section>
      )}

      <BarraLivello dati={dati} />

      {daRivedere && !dati.revisioni.some((x) => x.settimana === daRivedere) && (
        <a href="#/revisione" className="flex items-center gap-3 rounded-3xl border border-accento bg-carta p-4">
          <Distintivo nome="coppa" />
          <span className="flex-1 font-semibold">La revisione della settimana è pronta</span>
          <Icona nome="freccia" />
        </a>
      )}

      <Carta>
        <div className="flex items-center gap-4">
          <Anello valore={punteggio} />
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-sm font-semibold">Punteggio di {fatto ? 'oggi' : 'ieri'}</p>
            {punteggio === null && <p className="text-sm text-tenue">Ancora nessun dato</p>}
            <ul className="flex flex-col gap-1">
              {punteggio !== null && AREE_PUNTEGGIO.map((a) => {
                const punti = puntiArea(a, dataPunteggio, c);
                return punti === null ? null : (
                  <li key={a} className="flex items-center gap-2 text-xs text-tenue">
                    <span className="size-2 flex-none rounded-full" style={{ background: `var(--color-${a})` }} />
                    <span className="truncate">{nomi[a]}</span>
                    <b className="ml-auto text-testo">{Math.round(punti)}</b>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <a href="#/checkin" className={`mt-4 block rounded-2xl py-3.5 text-center font-semibold transition active:scale-95 ${fatto ? 'bg-rilievo' : 'sfumatura text-white'}`}>
          {fatto ? 'Modifica il check-in' : 'Check-in'}
        </a>
        {r.attive.sonno && !inPausa('sonno', aggiungiGiorni(oggi, 1), dati.vacanze) && (
          // il limite di stasera dipende dal calcio di oggi
          <p className="mt-3 flex items-center justify-center gap-2 text-sm text-tenue">
            <Icona nome="sonno" className="size-4" /> Stasera a letto entro le {limiteLetto(stasera, r)}
          </p>
        )}
      </Carta>

      {(r.attive.cervicale || r.attive.corpo) && (
        <div className="flex gap-3">
          {r.attive.cervicale && (
            <a href="#/routine-cervicale" className="flex flex-1 items-center gap-3 rounded-3xl border border-bordo bg-carta p-3 transition active:scale-95">
              <Distintivo nome="cervicale" />
              <span className="text-sm font-semibold">Inizia routine</span>
            </a>
          )}
          {r.attive.corpo && (
            <a href="#/routine-corpo" className="flex flex-1 items-center gap-3 rounded-3xl border border-bordo bg-carta p-3 transition active:scale-95">
              <Distintivo nome="corpo" />
              <span className="text-sm font-semibold">Corpo libero</span>
            </a>
          )}
        </div>
      )}

      {promemoria && <Misure misure={dati.misure} esercizi={dati.impostazioni.eserciziRecord} promemoria />}

      {r.attive.produttivita && !inPausa('produttivita', oggi, dati.vacanze) && (
        <Priorita key={oggi} data={oggi} iniziali={giorno?.priorita} />
      )}

      <CartaSfida dati={dati} />

      <Carta titolo="Questa settimana">
        <div className="flex flex-col gap-4">
          {AREE_SETTIMANALI.filter((a) => r.attive[a]).map((area) => {
            const fatte = sessioniSettimana(area, oggi, c);
            const obiettivo = area === 'corpo' ? r.corpoSettimana : r.calcioMax;
            const settimane = streakSettimanale(area, oggi, c);
            return (
              <div key={area} className="flex items-center gap-3">
                <Distintivo nome={area} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex justify-between gap-2 text-sm">
                    <span>{nomi[area]} <b>{fatte}/{obiettivo}</b></span>
                    <span className="text-xs text-tenue">
                      {inPausa(area, oggi, dati.vacanze) ? 'in pausa' : `${settimane} ${settimane === 1 ? 'settimana' : 'settimane'} di fila`}
                    </span>
                  </div>
                  <Barra valore={fatte} massimo={obiettivo} colore={`var(--color-${area})`} />
                </div>
              </div>
            );
          })}
          {r.attive.cervicale && (
            <div className="flex items-center gap-3">
              <Distintivo nome="cervicale" />
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-sm">{nomi.cervicale} <b>{cervicaleFatti}/{r.cervicaleGiorni}</b></p>
                <Barra valore={cervicaleFatti} massimo={r.cervicaleGiorni} colore="var(--color-cervicale)" />
              </div>
            </div>
          )}
        </div>
      </Carta>

      <div className="grid grid-cols-2 gap-3">
        {AREE_STREAK_GIORNO.filter((a) => r.attive[a]).map((area) => {
          const s = streakGiornaliera(area, oggi, c);
          const pausa = inPausa(area, oggi, dati.vacanze);
          return (
            <Carta key={area}>
              <div className="flex items-center justify-between">
                <Distintivo nome={area} />
                <span className={`flex items-center gap-1 text-2xl font-bold ${s.giorni > 0 ? '' : 'text-tenue'}`}>
                  <Icona nome="fiamma" className={`size-5 ${s.giorni > 0 ? 'text-corpo' : ''}`} />
                  {s.giorni}
                </span>
              </div>
              <p className="mt-2 truncate text-sm font-medium">{nomi[area]}</p>
              <p className="text-xs text-tenue">{pausa ? 'In pausa' : `Jolly rimasti: ${s.jollyRimasti}`}</p>
            </Carta>
          );
        })}
      </div>
    </>
  );
}

function Priorita({ data, iniziali }: { data: string; iniziali?: string[] }) {
  const [testi, setTesti] = useState([0, 1, 2].map((i) => iniziali?.[i] ?? ''));
  return (
    <Carta titolo="Le 3 priorità di oggi" icona="produttivita" destra="facoltative">
      <div className="flex flex-col gap-2">
        {testi.map((t, i) => (
          <input key={i} value={t} placeholder={`Priorità ${i + 1}`} aria-label={`Priorità ${i + 1}`} maxLength={120}
            onChange={(e) => {
              const nuovi = testi.map((x, j) => (j === i ? e.target.value : x));
              setTesti(nuovi);
              // salva subito: chiudendo l'app non si perde nulla
              salvaGiorno(data, { priorita: nuovi });
            }} />
        ))}
      </div>
    </Carta>
  );
}
