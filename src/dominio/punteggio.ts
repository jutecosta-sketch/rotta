import { aggiungiGiorni } from './date';
import { puntiDieta } from './dieta';
import { inPausa, regoleAl } from './regole';
import { puntiSonno } from './sonno';
import { AREE_PUNTEGGIO, type AreaPunteggio, type Giorno, type Regole, type Vacanza } from './tipi';

export interface Contesto {
  giorni: Map<string, Giorno>;
  regole: Regole[];
  vacanze: Vacanza[];
}

export const creaContesto = (giorni: Giorno[], regole: Regole[], vacanze: Vacanza[]): Contesto => ({
  giorni: new Map(giorni.map((g) => [g.data, g])),
  regole,
  vacanze,
});

export function puntiSchermo(minuti: number, r: Regole): number {
  if (minuti <= r.maxSchermo) return 100;
  if (minuti >= r.zeroSchermo) return 0;
  return (100 * (r.zeroSchermo - minuti)) / (r.zeroSchermo - r.maxSchermo);
}

/** Punti 0-100 di un'area; null = non conta (non registrata, disattivata o in pausa). */
export function puntiArea(area: AreaPunteggio, data: string, c: Contesto): number | null {
  const g = c.giorni.get(data);
  const r = regoleAl(data, c.regole);
  if (!g || !r.attive[area] || inPausa(area, data, c.vacanze)) return null;
  switch (area) {
    case 'sonno':
      return puntiSonno(g, c.giorni.get(aggiungiGiorni(data, -1)), r);
    case 'dieta':
      return puntiDieta(data, c.giorni, c.vacanze);
    case 'cervicale':
      return g.cervicale === undefined ? null : g.cervicale ? 100 : 0;
    case 'schermo':
      return g.minutiSchermo === undefined ? null : puntiSchermo(g.minutiSchermo, r);
    case 'produttivita': {
      const scritte = g.priorita?.some((p) => p.trim() !== '');
      if (g.prioritaCompletate === undefined && !scritte) return null;
      return (100 * Math.min(g.prioritaCompletate ?? 0, 3)) / 3;
    }
  }
}

/** Media pesata delle aree disponibili. Senza check-in non c'è punteggio. */
export function punteggioGiorno(data: string, c: Contesto): number | null {
  if (!c.giorni.get(data)?.checkin) return null;
  const r = regoleAl(data, c.regole);
  let somma = 0;
  let pesi = 0;
  for (const area of AREE_PUNTEGGIO) {
    const punti = puntiArea(area, data, c);
    if (punti === null) continue;
    somma += punti * r.pesi[area];
    pesi += r.pesi[area];
  }
  return pesi > 0 ? Math.round(somma / pesi) : null;
}
