import { aggiungiGiorni, giornoSettimana, intervallo, lunedi } from '../date';
import { puntiArea, punteggioGiorno, type Contesto } from '../punteggio';
import { media } from '../statistiche';
import { AREE_PUNTEGGIO, type AreaFocus, type Misura, type Revisione, type Riepilogo } from '../tipi';
import { tassoSettimana } from './tassi';

/** Lunedì della settimana da rivedere: da domenica alle 18 a tutto lunedì, altrimenti null. */
export function settimanaDaRivedere(oggi: string, ora: number): string | null {
  const giorno = giornoSettimana(oggi);
  // le ore prima delle 4 sono la coda della sera precedente
  if (giorno === 6 && (ora >= 18 || ora < 4)) return lunedi(oggi);
  if (giorno === 0) return aggiungiGiorni(oggi, -7);
  return null;
}

/** L'area focus scelta vale per la settimana successiva a quella rivista. */
export const focusAttivo = (oggi: string, revisioni: Revisione[]): AreaFocus | undefined =>
  revisioni.find((r) => r.settimana === aggiungiGiorni(lunedi(oggi), -7))?.focus;

const giorniDi = (s: string) => intervallo(s, aggiungiGiorni(s, 6));
const intero = (v: number | null) => (v === null ? null : Math.round(v));

function andamento(misure: Misura[], settimana: string, campo: 'pesoKg' | 'vitaCm') {
  const ordinate = misure
    .filter((m) => m[campo] !== undefined && m.settimana <= settimana)
    .sort((a, b) => a.settimana.localeCompare(b.settimana));
  const ultima = ordinate.at(-1);
  if (!ultima || ultima.settimana !== settimana) return null;
  const prima = ordinate.at(-2);
  return {
    valore: ultima[campo]!,
    delta: prima ? Math.round((ultima[campo]! - prima[campo]!) * 10) / 10 : null,
  };
}

/** A parità di rendimento si propone prima l'area più in alto in questo elenco. */
const ORDINE: AreaFocus[] = ['cervicale', 'corpo', 'sonno', 'dieta', 'schermo', 'produttivita', 'calcio'];

export function riepilogo(settimana: string, c: Contesto, misure: Misura[]): Riepilogo {
  const punteggio = (s: string) => intero(media(giorniDi(s).map((d) => punteggioGiorno(d, c))));

  // rendimento per area: punti medi per quelle giornaliere, obiettivo settimanale per le altre
  const rendimento = ORDINE.map((area) => {
    const giornaliera = (AREE_PUNTEGGIO as readonly string[]).includes(area) && area !== 'cervicale';
    const v = giornaliera
      ? media(giorniDi(settimana).map((d) => puntiArea(area as (typeof AREE_PUNTEGGIO)[number], d, c)))
      : (tassoSettimana(area, settimana, c, 1)?.tasso ?? null);
    return { area, v: v === null ? null : giornaliera ? v / 100 : v };
  }).filter((x): x is { area: AreaFocus; v: number } => x.v !== null);
  const ordinate = [...rendimento].sort((a, b) => a.v - b.v);

  const obiettivi = ORDINE.flatMap((area) => {
    const t = tassoSettimana(area, settimana, c, 1);
    // per i giornalieri la settimana è riuscita con almeno il 90%
    return t && area !== 'produttivita' ? [{ area, fatto: t.fatto, su: t.su, raggiunto: t.tasso >= 0.9 }] : [];
  });

  return {
    punteggio: punteggio(settimana),
    punteggioPrecedente: punteggio(aggiungiGiorni(settimana, -7)),
    migliore: ordinate.at(-1)?.area ?? null,
    debole: ordinate[0]?.area ?? null,
    obiettivi,
    vita: andamento(misure, settimana, 'vitaCm'),
    peso: andamento(misure, settimana, 'pesoKg'),
  };
}
