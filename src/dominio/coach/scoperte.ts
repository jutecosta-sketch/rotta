import { aggiungiGiorni } from '../date';
import type { Contesto } from '../punteggio';
import { inPausa, regoleAl } from '../regole';
import { minutiSera } from '../sonno';
import { media } from '../statistiche';
import type { AreaId, Giorno, SessioneFocus } from '../tipi';

/** Soglie sotto le quali un collegamento non viene mostrato. */
export const SOGLIE = {
  giorniMinimi: 14,
  perGruppo: 5,
  energia: 0.5, // punti su 5
  priorita: 0.5, // priorità completate
  minutiLetto: 20,
  oreSonno: 0.4,
  minutiFocus: 20,
};

export interface Scoperta {
  id: string;
  testo: string;
}

const uno = (v: number) => v.toLocaleString('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const orario = (minuti: number) => {
  const m = Math.round(minuti) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export function scoperte(c: Contesto, sessioni: SessioneFocus[] = []): Scoperta[] {
  const giorni = [...c.giorni.values()].filter((g) => g.checkin).sort((a, b) => a.data.localeCompare(b.data));
  if (giorni.length < SOGLIE.giorniMinimi) return [];

  const valido = (area: AreaId, g: Giorno | undefined) => (g && !inPausa(area, g.data, c.vacanze) ? g : undefined);
  const domani = (g: Giorno) => c.giorni.get(aggiungiGiorni(g.data, 1));
  const out: Scoperta[] = [];

  /** Divide i giorni in due gruppi e confronta la media di un valore. */
  function confronta(
    id: string,
    gruppo: (g: Giorno) => boolean | undefined,
    valore: (g: Giorno) => number | undefined,
    soglia: number,
    frase: (si: number, no: number) => string,
  ) {
    const si: number[] = [];
    const no: number[] = [];
    for (const g of giorni) {
      const parte = gruppo(g);
      const v = valore(g);
      if (parte !== undefined && v !== undefined) (parte ? si : no).push(v);
    }
    if (si.length < SOGLIE.perGruppo || no.length < SOGLIE.perGruppo) return;
    const a = media(si)!;
    const b = media(no)!;
    if (Math.abs(a - b) >= soglia) out.push({ id, testo: frase(a, b) });
  }

  const dormito = (g: Giorno) => {
    const v = valido('sonno', g)?.oreSonno;
    return v === undefined ? undefined : v >= 7;
  };
  const energia = (g: Giorno) => valido('energia', g)?.energia;
  confronta('sonno-energia', dormito, energia, SOGLIE.energia, (a, b) =>
    `Nei giorni in cui avevi dormito almeno 7 ore l’energia media è stata ${uno(a)}, contro ${uno(b)} dopo notti più corte.`);
  confronta('sonno-priorita', dormito, (g) => valido('produttivita', g)?.prioritaCompletate, SOGLIE.priorita, (a, b) =>
    `Nei giorni dopo almeno 7 ore di sonno hai completato in media ${uno(a)} priorità, contro ${uno(b)}.`);
  confronta(
    'schermo-letto',
    (g) => {
      const v = valido('schermo', g)?.minutiSchermo;
      return v === undefined ? undefined : v > regoleAl(g.data, c.regole).maxSchermo;
    },
    (g) => {
      // l'orario di quella sera è registrato nel giorno successivo
      const ora = valido('sonno', domani(g))?.aLetto;
      return ora ? minutiSera(ora) : undefined;
    },
    SOGLIE.minutiLetto,
    (a, b) => `Nei giorni con lo schermo oltre il limite sei andato a letto in media alle ${orario(a)}, negli altri alle ${orario(b)}.`,
  );

  const allenato = (g: Giorno) => (g.allenamento ? g.allenamento.length > 0 : undefined);
  confronta('allenamento-energia', allenato, energia, SOGLIE.energia, (a, b) =>
    `Nei giorni con allenamento l’energia media è stata ${uno(a)}, senza ${uno(b)}.`);
  confronta('allenamento-sonno', allenato, (g) => valido('sonno', domani(g))?.oreSonno, SOGLIE.oreSonno, (a, b) =>
    `Nelle notti dopo un allenamento hai dormito in media ${uno(a)} ore, nelle altre ${uno(b)}.`);
  confronta('cervicale-energia', (g) => valido('cervicale', g)?.cervicale, energia, SOGLIE.energia, (a, b) =>
    `Nei giorni con gli esercizi cervicale l’energia media è stata ${uno(a)}, senza ${uno(b)}.`);

  // il focus si confronta solo da quando il timer è stato usato la prima volta
  const inizioFocus = sessioni.map((s) => s.data).sort()[0];
  const minutiFocus = (g: Giorno) =>
    inizioFocus && g.data >= inizioFocus
      ? sessioni.filter((s) => s.data === g.data).reduce((a, s) => a + s.minuti, 0)
      : undefined;
  confronta('sonno-focus', dormito, minutiFocus, SOGLIE.minutiFocus, (a, b) =>
    `Nei giorni dopo almeno 7 ore di sonno hai fatto in media ${Math.round(a)} minuti di focus, contro ${Math.round(b)}.`);
  confronta(
    'focus-priorita',
    (g) => {
      const m = minutiFocus(g);
      return m === undefined ? undefined : m > 0;
    },
    (g) => valido('produttivita', g)?.prioritaCompletate,
    SOGLIE.priorita,
    (a, b) => `Nei giorni con sessioni focus hai completato in media ${uno(a)} priorità, senza ${uno(b)}.`,
  );

  return out;
}
