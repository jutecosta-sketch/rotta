// Settimane di esempio per i test. 2026-03-02 è un lunedì.
import { aggiungiGiorni } from '../date';
import { REGOLE_PREDEFINITE } from '../predefiniti';
import { creaContesto } from '../punteggio';
import type { Giorno, Regole, Vacanza } from '../tipi';
import type { Situazione } from './situazione';

export const LUN = '2026-03-02';
export const data = (settimana: number, giorno: number) => aggiungiGiorni(LUN, settimana * 7 + giorno);

type Profilo = (giorno: number) => Partial<Giorno>;

export const buona: Profilo = (i) => ({
  aLetto: '22:45', oreSonno: 8, dieta: i === 5 ? 'libero' : 'ok',
  allenamento: [0, 2, 4].includes(i) ? ['corpo'] : i === 5 ? ['calcio'] : [],
  cervicale: true, minutiSchermo: 140, priorita: ['a', 'b', 'c'], prioritaCompletate: 3, energia: 4,
});

export const cattiva: Profilo = (i) => ({
  aLetto: '00:30', oreSonno: 5.5, dieta: i % 2 === 0 ? 'no' : 'parziale', allenamento: [],
  cervicale: i === 0, minutiSchermo: 260, priorita: ['a'], prioritaCompletate: 0, energia: 2,
});

/** Calcio il mercoledì e il sabato, con a letto più tardi la sera della partita. */
export const conCalcio: Profilo = (i) => ({
  ...buona(i),
  allenamento: i === 2 || i === 5 ? ['calcio'] : [],
  aLetto: i === 3 || i === 6 ? '00:15' : '22:45',
});

export const settimana = (n: number, profilo: Profilo, giorni = 7): Giorno[] =>
  Array.from({ length: giorni }, (_, i) => ({ data: data(n, i), checkin: 'x', ...profilo(i) }));

export const VACANZA: Vacanza = {
  dal: data(1, 0), al: data(1, 6),
  aree: ['sonno', 'dieta', 'corpo', 'calcio', 'cervicale', 'schermo', 'produttivita', 'energia'],
};

export function situazione(
  giorni: Giorno[],
  oggi: string,
  extra: Partial<Omit<Situazione, 'c' | 'r'>> & { vacanze?: Vacanza[]; regole?: Regole } = {},
): Situazione {
  const { vacanze = [], regole = REGOLE_PREDEFINITE, ...resto } = extra;
  return { oggi, ora: 9, giorniCalcio: [], ...resto, r: regole, c: creaContesto(giorni, [regole], vacanze) };
}
