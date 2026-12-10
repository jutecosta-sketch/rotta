import { aggiungiGiorni, intervallo } from './date';
import { puntiArea, punteggioGiorno, type Contesto } from './punteggio';
import { inPausa } from './regole';
import type { AreaId } from './tipi';

export const media = (valori: (number | null | undefined)[]): number | null => {
  const v = valori.filter((x): x is number => typeof x === 'number');
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

export function serie(oggi: string, quanti: number, c: Contesto) {
  return intervallo(aggiungiGiorni(oggi, 1 - quanti), oggi).map((data) => {
    const g = c.giorni.get(data);
    const valido = (area: AreaId, v: number | undefined) =>
      v === undefined || inPausa(area, data, c.vacanze) ? null : v;
    return {
      data,
      punteggio: punteggioGiorno(data, c),
      dieta: puntiArea('dieta', data, c),
      cervicale: puntiArea('cervicale', data, c),
      oreSonno: valido('sonno', g?.oreSonno),
      puntiSonno: puntiArea('sonno', data, c),
      schermo: valido('schermo', g?.minutiSchermo),
      priorita: valido('produttivita', g?.prioritaCompletate),
      energia: valido('energia', g?.energia),
    };
  });
}

/** Percentuale dei giorni registrati in cui l'obiettivo è pieno (100). */
export function percentualePiena(valori: (number | null)[]): number | null {
  return media(valori.map((v) => (v === null ? null : v === 100 ? 100 : 0)));
}
