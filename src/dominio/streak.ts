import { aggiungiGiorni, intervallo, lunedi } from './date';
import { puntiArea, type Contesto } from './punteggio';
import { inPausa, regoleAl } from './regole';
import { limiteLetto, orarioRispettato } from './sonno';
import type { AreaSettimanale, AreaStreakGiorno } from './tipi';

export interface Streak {
  giorni: number;
  jollyRimasti: number;
}

/** L'obiettivo del giorno è stato raggiunto? */
export function riuscito(area: AreaStreakGiorno, data: string, c: Contesto): boolean {
  const g = c.giorni.get(data);
  if (!g) return false;
  if (area === 'sonno') {
    // per la streak conta solo l'orario
    const ieri = c.giorni.get(aggiungiGiorni(data, -1));
    return g.aLetto !== undefined && orarioRispettato(g.aLetto, limiteLetto(ieri, regoleAl(data, c.regole)));
  }
  return puntiArea(area, data, c) === 100;
}

const primoCheckin = (c: Contesto): string | undefined =>
  [...c.giorni.values()].filter((g) => g.checkin).map((g) => g.data).sort()[0];

/** Valore della streak giorno per giorno, con i jolly usati nella settimana. */
export function andamentoStreak(area: AreaStreakGiorno, oggi: string, c: Contesto) {
  const inizio = primoCheckin(c);
  const passi: { data: string; giorni: number; usati: number }[] = [];
  let conteggio = 0;
  let settimana = '';
  let usati = 0;
  for (const data of inizio ? intervallo(inizio, oggi) : []) {
    if (lunedi(data) !== settimana) {
      settimana = lunedi(data);
      usati = 0;
    }
    const salta = inPausa(area, data, c.vacanze) || (data === oggi && !c.giorni.get(data)?.checkin); // oggi non è ancora finito
    if (!salta) {
      if (riuscito(area, data, c)) conteggio++;
      else if (conteggio > 0) {
        if (usati < regoleAl(data, c.regole).jollySettimana) usati++;
        else conteggio = 0;
      }
    }
    passi.push({ data, giorni: conteggio, usati });
  }
  return passi;
}

export function streakGiornaliera(area: AreaStreakGiorno, oggi: string, c: Contesto): Streak {
  const ultimo = andamentoStreak(area, oggi, c).at(-1);
  const usati = ultimo && lunedi(ultimo.data) === lunedi(oggi) ? ultimo.usati : 0;
  return {
    giorni: ultimo?.giorni ?? 0,
    jollyRimasti: Math.max(regoleAl(oggi, c.regole).jollySettimana - usati, 0),
  };
}

export function sessioniSettimana(area: AreaSettimanale, giornoDellaSettimana: string, c: Contesto): number {
  const inizio = lunedi(giornoDellaSettimana);
  return intervallo(inizio, aggiungiGiorni(inizio, 6)).filter((d) =>
    c.giorni.get(d)?.allenamento?.includes(area),
  ).length;
}

export function obiettivoSettimanale(area: AreaSettimanale, data: string, c: Contesto): number {
  const r = regoleAl(data, c.regole);
  return area === 'corpo' ? r.corpoSettimana : r.calcioMin;
}

/** Settimane consecutive con obiettivo raggiunto. Quella in corso conta appena è raggiunto. */
export function streakSettimanale(area: AreaSettimanale, oggi: string, c: Contesto): number {
  const inizio = primoCheckin(c);
  if (!inizio) return 0;
  let conteggio = 0;
  for (let s = lunedi(inizio); s <= oggi; s = aggiungiGiorni(s, 7)) {
    const domenica = aggiungiGiorni(s, 6);
    if (sessioniSettimana(area, s, c) >= obiettivoSettimanale(area, s, c)) conteggio++;
    else if (domenica >= oggi) continue; // settimana ancora in corso
    else if (!intervallo(s, domenica).some((d) => inPausa(area, d, c.vacanze))) conteggio = 0;
  }
  return conteggio;
}
