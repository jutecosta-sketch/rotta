import { aggiungiGiorni, lunedi } from './date';
import { inPausa } from './regole';
import type { Giorno, Vacanza } from './tipi';

/** Il primo pasto libero della settimana (lun-dom) vale come rispettato, dal secondo "parziale". */
export function puntiDieta(
  data: string,
  giorni: Map<string, Giorno>,
  vacanze: Vacanza[],
): number | null {
  const esito = giorni.get(data)?.dieta;
  if (!esito) return null;
  if (esito === 'ok') return 100;
  if (esito === 'parziale') return 50;
  if (esito === 'no') return 0;
  for (let d = lunedi(data); d < data; d = aggiungiGiorni(d, 1)) {
    if (giorni.get(d)?.dieta === 'libero' && !inPausa('dieta', d, vacanze)) return 50;
  }
  return 100;
}
