import { REGOLE_PREDEFINITE } from './predefiniti';
import type { AreaId, Regole, Vacanza } from './tipi';

/** Le regole in vigore in una certa data (l'elenco può essere in qualsiasi ordine). */
export function regoleAl(data: string, elenco: Regole[]): Regole {
  let scelta: Regole | undefined;
  for (const r of elenco) {
    if (r.validoDal <= data && (!scelta || r.validoDal > scelta.validoDal)) scelta = r;
  }
  return scelta ?? REGOLE_PREDEFINITE;
}

export const inPausa = (area: AreaId, data: string, vacanze: Vacanza[]) =>
  vacanze.some((v) => v.dal <= data && data <= v.al && v.aree.includes(area));
