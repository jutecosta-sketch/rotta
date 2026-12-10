import { aggiungiGiorni, intervallo } from '../date';
import { puntiArea, type Contesto } from '../punteggio';
import { inPausa, regoleAl } from '../regole';
import { riuscito, sessioniSettimana } from '../streak';
import type { AreaFocus } from '../tipi';

export interface Tasso {
  fatto: number;
  su: number;
  tasso: number; // 0-1
}

/**
 * Quanto è stato raggiunto l'obiettivo di un'area nella settimana che inizia `lunedi`.
 * null = dati insufficienti (meno di `minimo` check-in), area disattivata o in pausa.
 */
export function tassoSettimana(area: AreaFocus, lunedi: string, c: Contesto, minimo = 5): Tasso | null {
  const tutti = intervallo(lunedi, aggiungiGiorni(lunedi, 6));
  const r = regoleAl(lunedi, c.regole);
  if (!r.attive[area]) return null;
  const validi = tutti.filter((d) => c.giorni.get(d)?.checkin && !inPausa(area, d, c.vacanze));
  if (validi.length < minimo) return null;

  const crea = (fatto: number, su: number): Tasso => ({ fatto, su, tasso: su > 0 ? Math.min(fatto / su, 1) : 0 });
  // gli obiettivi settimanali non si possono giudicare se parte della settimana era in pausa
  const pausa = tutti.some((d) => inPausa(area, d, c.vacanze));

  switch (area) {
    case 'sonno':
    case 'schermo':
    case 'dieta':
      return crea(validi.filter((d) => riuscito(area, d, c)).length, validi.length);
    case 'cervicale':
      return pausa ? null : crea(validi.filter((d) => riuscito(area, d, c)).length, r.cervicaleGiorni);
    case 'corpo':
      return pausa ? null : crea(sessioniSettimana(area, lunedi, c), r.corpoSettimana);
    case 'calcio':
      return pausa ? null : crea(sessioniSettimana(area, lunedi, c), r.calcioMin);
    case 'produttivita': {
      const punti = validi.map((d) => puntiArea(area, d, c)).filter((p): p is number => p !== null);
      return punti.length ? crea(Math.round(punti.reduce((a, b) => a + b, 0) / 100 * 10) / 10, punti.length) : null;
    }
  }
}
