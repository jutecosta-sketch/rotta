import type { Contesto } from '../punteggio';
import type { AreaFocus, Regole } from '../tipi';

/** Tutto ciò che le regole del coach possono guardare. */
export interface Situazione {
  oggi: string;
  ora: number; // 0-23
  c: Contesto;
  r: Regole;
  giorniCalcio: number[];
  focus?: AreaFocus;
}
