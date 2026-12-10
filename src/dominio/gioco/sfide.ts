// Le sfide settimanali. Per aggiungerne una basta un nuovo elemento dell'elenco.
import { riepilogo } from '../coach/revisione';
import { aggiungiGiorni, giornoSettimana, intervallo, lunedi } from '../date';
import { puntiArea, type Contesto } from '../punteggio';
import { inPausa, regoleAl } from '../regole';
import { minutiSera } from '../sonno';
import type { AreaFocus, Giorno, Misura, SceltaSfida } from '../tipi';

export interface Sfida {
  id: string;
  area: AreaFocus;
  titolo: string;
  /** Quanti giorni (o sessioni) servono nella settimana. */
  obiettivo: number;
  /** Domanda sì/no da aggiungere al check-in mentre la sfida è attiva. */
  domanda?: string;
  vale: (g: Giorno, data: string, c: Contesto) => boolean;
}

const aLettoEntro = (g: Giorno, ora: string) => !!g.aLetto && minutiSera(g.aLetto) <= minutiSera(ora);

export const SFIDE: Sfida[] = [
  { id: 'telefono-mattino', area: 'schermo', titolo: 'Niente telefono nella prima ora dopo il risveglio, 5 giorni su 7', obiettivo: 5,
    domanda: 'Niente telefono nella prima ora?', vale: (g) => g.sfida === true },
  { id: 'schermo-150', area: 'schermo', titolo: 'Schermo sotto i 150 minuti per 5 giorni', obiettivo: 5,
    vale: (g) => g.minutiSchermo !== undefined && g.minutiSchermo < 150 },
  { id: 'cervicale-7', area: 'cervicale', titolo: 'Cervicale tutti i 7 giorni', obiettivo: 7,
    vale: (g) => g.cervicale === true },
  { id: 'letto-2245', area: 'sonno', titolo: 'A letto entro le 22:45 per 4 sere', obiettivo: 4,
    vale: (g) => aLettoEntro(g, '22:45') },
  { id: 'niente-schermo-letto', area: 'sonno', titolo: 'Telefono fuori dalla camera per 5 notti', obiettivo: 5,
    domanda: 'Telefono fuori dalla camera stanotte?', vale: (g) => g.sfida === true },
  { id: 'corpo-4', area: 'corpo', titolo: '4 sessioni di corpo libero', obiettivo: 4,
    vale: (g) => !!g.allenamento?.includes('corpo') },
  { id: 'calcio-2', area: 'calcio', titolo: '2 partite di calcio', obiettivo: 2,
    vale: (g) => !!g.allenamento?.includes('calcio') },
  { id: 'dieta-6', area: 'dieta', titolo: 'Dieta rispettata 6 giorni', obiettivo: 6,
    vale: (_, data, c) => puntiArea('dieta', data, c) === 100 },
  { id: 'priorita-4', area: 'produttivita', titolo: '3 priorità su 3 per 4 giorni', obiettivo: 4,
    vale: (g) => g.prioritaCompletate === 3 },
];

export const sfidaDa = (id: string | null | undefined) => SFIDE.find((s) => s.id === id);

export function progresso(sfida: Sfida, settimana: string, c: Contesto) {
  const fatti = intervallo(settimana, aggiungiGiorni(settimana, 6)).filter((d) => {
    const g = c.giorni.get(d);
    return !!g && !inPausa(sfida.area, d, c.vacanze) && sfida.vale(g, d, c);
  }).length;
  return { fatti, su: sfida.obiettivo, completata: fatti >= sfida.obiettivo };
}

/** La sfida attiva nella settimana di una data, se ne è stata scelta una. */
export const sfidaAttiva = (data: string, scelte: SceltaSfida[]) =>
  sfidaDa(scelte.find((s) => s.settimana === lunedi(data))?.sfida);

/** Si sceglie lunedì o martedì, così la sfida resta raggiungibile. */
export const siPuoScegliere = (oggi: string, scelte: SceltaSfida[]) =>
  giornoSettimana(oggi) <= 1 && !scelte.some((s) => s.settimana === lunedi(oggi));

/** Tre proposte di aree diverse; la prima riguarda l'area più debole della settimana scorsa. */
export function proposteSfide(oggi: string, c: Contesto, misure: Misura[]): Sfida[] {
  const settimana = lunedi(oggi);
  const attive = regoleAl(oggi, c.regole).attive;
  const disponibili = SFIDE.filter((s) => attive[s.area] && !inPausa(s.area, oggi, c.vacanze));
  const debole = riepilogo(aggiungiGiorni(settimana, -7), c, misure).debole;

  // l'ordine cambia ogni settimana, ma resta uguale per tutta la settimana
  const giro = Math.round(intervallo('2026-01-05', settimana).length / 7);
  const ruotate = disponibili.map((_, i) => disponibili[(i + giro) % disponibili.length]);
  const ordinate = [...ruotate].sort((a, b) => Number(b.area === debole) - Number(a.area === debole));

  const scelte: Sfida[] = [];
  for (const s of ordinate) {
    if (scelte.length < 3 && !scelte.some((x) => x.area === s.area)) scelte.push(s);
  }
  return scelte;
}

/** Sfide completate, con la settimana di riferimento. */
export const completate = (scelte: SceltaSfida[], c: Contesto) =>
  scelte.filter((s) => {
    const sfida = sfidaDa(s.sfida);
    return !!sfida && progresso(sfida, s.settimana, c).completata;
  });
