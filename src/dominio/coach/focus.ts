import { intervallo } from '../date';
import { REGOLE_COACH, type RegolaCoach } from './regole';
import type { Situazione } from './situazione';

/** Spinta data all'area focus scelta nella revisione settimanale. */
export const BONUS_FOCUS = 25;

export interface Focus {
  id: string;
  area: RegolaCoach['area'];
  testo: string;
}

/** Un solo messaggio: la regola più importante che scatta. La variante cambia ogni giorno. */
export function focusDelGiorno(s: Situazione, regole: RegolaCoach[] = REGOLE_COACH): Focus | null {
  const peso = (r: RegolaCoach) => r.priorita + (r.area && r.area === s.focus ? BONUS_FOCUS : 0);
  const numeroGiorno = intervallo('2026-01-01', s.oggi).length;
  for (const regola of [...regole].sort((a, b) => peso(b) - peso(a))) {
    const valori = regola.valuta(s);
    if (!valori) continue;
    const testo = regola.testi[numeroGiorno % regola.testi.length].replace(/\{(\w+)\}/g, (_, k) => String(valori[k] ?? ''));
    return { id: regola.id, area: regola.area, testo };
  }
  return null;
}
