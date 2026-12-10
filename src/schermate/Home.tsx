import { useState } from 'react';
import { Misure } from '../componenti/Misure';
import { Barra, Carta } from '../componenti/ui';
import { salvaGiorno } from '../db/db';
import { aggiungiGiorni, formatta, giornoSettimana, intervallo, lunedi, oggiLogico } from '../dominio/date';
import { creaContesto, puntiArea, punteggioGiorno } from '../dominio/punteggio';
import { inPausa, regoleAl } from '../dominio/regole';
import { limiteLetto } from '../dominio/sonno';
import { sessioniSettimana, streakGiornaliera, streakSettimanale } from '../dominio/streak';
import { AREE_SETTIMANALI, AREE_STREAK_GIORNO, type Dati } from '../dominio/tipi';

export function Home({ dati }: { dati: Dati }) {
  const oggi = oggiLogico();
  const ieri = aggiungiGiorni(oggi, -1);
  const c = creaContesto(dati.giorni, dati.regole, dati.vacanze);
  const r = regoleAl(oggi, dati.regole);
  const { nomi, nomeApp } = dati.impostazioni;
  const giorno = c.giorni.get(oggi);
  const fatto = !!giorno?.checkin;
  const punteggio = punteggioGiorno(fatto ? oggi : ieri, c);
  const promemoria = giornoSettimana(oggi) === 6 && !dati.misure.some((m) => m.settimana === lunedi(oggi));
  const cervicaleFatti = intervallo(lunedi(oggi), oggi).filter((d) => puntiArea('cervicale', d, c) === 100).length;

  return (
    <>
      <header>
        <h1 className="text-2xl font-bold">{nomeApp}</h1>
        <p className="text-sm text-tenue first-letter:uppercase">
          {formatta(oggi, { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </header>

      <Carta>
        <div className="text-center">
          <p className="text-sm text-tenue">Punteggio di {fatto ? 'oggi' : 'ieri'}</p>
          <p className="my-1 text-7xl font-bold">{punteggio ?? '–'}</p>
          {punteggio === null && <p className="text-sm text-tenue">Ancora nessun dato</p>}
        </div>
        <a href="#/checkin" className="mt-4 block rounded-2xl bg-accento py-4 text-center text-lg font-semibold text-white">
          {fatto ? 'Modifica il check-in' : 'Check-in'}
        </a>
        {r.attive.sonno && !inPausa('sonno', aggiungiGiorni(oggi, 1), dati.vacanze) && (
          // il limite di stasera dipende dal calcio di oggi
          <p className="mt-3 text-center text-sm text-tenue">🌙 Stasera a letto entro le {limiteLetto(giorno, r)}</p>
        )}
      </Carta>

      {promemoria && <Misure misure={dati.misure} promemoria />}

      {r.attive.produttivita && !inPausa('produttivita', oggi, dati.vacanze) && (
        <Priorita key={oggi} data={oggi} iniziali={giorno?.priorita} />
      )}

      <Carta titolo="Questa settimana">
        <div className="flex flex-col gap-3">
          {AREE_SETTIMANALI.filter((a) => r.attive[a]).map((area) => {
            const fatte = sessioniSettimana(area, oggi, c);
            const obiettivo = area === 'corpo' ? r.corpoSettimana : r.calcioMax;
            const settimane = streakSettimanale(area, oggi, c);
            return (
              <div key={area}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{nomi[area]} <b>{fatte}/{obiettivo}</b></span>
                  <span className="text-tenue">
                    {inPausa(area, oggi, dati.vacanze) ? '🏖️ in pausa' : `🔥 ${settimane} ${settimane === 1 ? 'settimana' : 'settimane'}`}
                  </span>
                </div>
                <Barra valore={fatte} massimo={obiettivo} />
              </div>
            );
          })}
          {r.attive.cervicale && (
            <div>
              <p className="mb-1 text-sm">{nomi.cervicale} <b>{cervicaleFatti}/{r.cervicaleGiorni}</b></p>
              <Barra valore={cervicaleFatti} massimo={r.cervicaleGiorni} />
            </div>
          )}
        </div>
      </Carta>

      <Carta titolo="Streak">
        <div className="grid grid-cols-2 gap-2">
          {AREE_STREAK_GIORNO.filter((a) => r.attive[a]).map((area) => {
            const s = streakGiornaliera(area, oggi, c);
            return (
              <div key={area} className="rounded-xl bg-rilievo p-3">
                <p className="text-sm text-tenue">{nomi[area]}</p>
                <p className="text-2xl font-bold">
                  {inPausa(area, oggi, dati.vacanze) ? '🏖️' : '🔥'} {s.giorni}
                  <span className="text-sm font-normal text-tenue"> {s.giorni === 1 ? 'giorno' : 'giorni'}</span>
                </p>
                <p className="text-xs text-tenue">Jolly rimasti: {s.jollyRimasti}</p>
              </div>
            );
          })}
        </div>
      </Carta>
    </>
  );
}

function Priorita({ data, iniziali }: { data: string; iniziali?: string[] }) {
  const [testi, setTesti] = useState([0, 1, 2].map((i) => iniziali?.[i] ?? ''));
  return (
    <Carta titolo="Le 3 priorità di oggi" destra="facoltative">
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
