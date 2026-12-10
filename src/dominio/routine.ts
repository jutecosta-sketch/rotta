import type { Esercizio, Giorno, TipoRoutine } from './tipi';

export interface Passo {
  nome: string;
  lato?: 'destra' | 'sinistra';
  secondi?: number;
  ripetizioni?: number;
}

/** Gli esercizi con due lati diventano due passi, uno per parte. */
export const passi = (esercizi: Esercizio[]): Passo[] =>
  esercizi.flatMap(({ nome, secondi, ripetizioni, lati }) =>
    lati
      ? (['destra', 'sinistra'] as const).map((lato) => ({ nome, lato, secondi, ripetizioni }))
      : [{ nome, secondi, ripetizioni }],
  );

/** Cosa segnare nel giorno quando la routine è finita. */
export function segnaRoutine(tipo: TipoRoutine, giorno: Giorno | undefined): Partial<Giorno> {
  if (tipo === 'cervicale') return { cervicale: true };
  const attuali = giorno?.allenamento ?? [];
  return { allenamento: attuali.includes('corpo') ? attuali : [...attuali, 'corpo'] };
}
