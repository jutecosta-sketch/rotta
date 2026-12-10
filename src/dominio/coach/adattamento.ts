import { aggiungiGiorni } from '../date';
import type { Contesto } from '../punteggio';
import { inPausa, regoleAl } from '../regole';
import { minutiSera } from '../sonno';
import type { ObiettivoAdattabile, Proposta, Regole, Revisione } from '../tipi';
import { tassoSettimana } from './tassi';

export const ADATTAMENTO = {
  settimane: 3,
  alzaDa: 0.9,
  abbassaSotto: 0.4,
  pausaDopoDecisione: 3, // settimane senza nuove proposte sullo stesso obiettivo
};

const orario = (minuti: number) => {
  const m = minuti % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const tra = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** La dieta non c'è di proposito: i suoi obiettivi non vengono mai toccati. */
const OBIETTIVI = {
  oraLetto: {
    area: 'sonno',
    nuovo: (r: Regole, su: boolean) => orario(tra(minutiSera(r.oraLetto) + (su ? -15 : 15), 22 * 60, 24 * 60)),
  },
  maxSchermo: {
    area: 'schermo',
    nuovo: (r: Regole, su: boolean) => tra(r.maxSchermo + (su ? -15 : 15), 90, 300),
  },
  cervicaleGiorni: {
    area: 'cervicale',
    nuovo: (r: Regole, su: boolean) => tra(r.cervicaleGiorni + (su ? 1 : -1), 1, 7),
  },
  corpoSettimana: {
    area: 'corpo',
    nuovo: (r: Regole, su: boolean) => tra(r.corpoSettimana + (su ? 1 : -1), 1, 6),
  },
} as const;

/** Proposte per la revisione della settimana che inizia `settimana`. Non applica nulla. */
export function proposte(settimana: string, c: Contesto, revisioni: Revisione[]): Proposta[] {
  const out: Proposta[] = [];
  const attuali = regoleAl(aggiungiGiorni(settimana, 7), c.regole);
  const limite = aggiungiGiorni(settimana, -7 * ADATTAMENTO.pausaDopoDecisione);

  for (const [obiettivo, { area, nuovo }] of Object.entries(OBIETTIVI) as [ObiettivoAdattabile, (typeof OBIETTIVI)[ObiettivoAdattabile]][]) {
    const recente = revisioni.some(
      (r) => r.settimana > limite && r.settimana < settimana && r.decisioni.some((d) => d.obiettivo === obiettivo),
    );
    if (recente) continue;

    // le ultime settimane valide: quelle di vacanza si saltano, quelle senza dati interrompono la serie
    const tassi: number[] = [];
    for (let s = settimana, salti = 0; tassi.length < ADATTAMENTO.settimane && salti < 8; s = aggiungiGiorni(s, -7)) {
      const t = tassoSettimana(area, s, c);
      if (t) tassi.push(t.tasso);
      else if ([0, 1, 2, 3, 4, 5, 6].some((i) => inPausa(area, aggiungiGiorni(s, i), c.vacanze))) salti++;
      else break;
    }
    if (tassi.length < ADATTAMENTO.settimane) continue;

    const verso = tassi.every((t) => t >= ADATTAMENTO.alzaDa)
      ? 'alza'
      : tassi.every((t) => t < ADATTAMENTO.abbassaSotto)
        ? 'abbassa'
        : null;
    if (!verso) continue;
    const da = attuali[obiettivo];
    const a = nuovo(attuali, verso === 'alza');
    if (a !== da) out.push({ obiettivo, da, a, verso });
  }
  return out;
}
