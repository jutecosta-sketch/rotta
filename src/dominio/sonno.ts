import type { Giorno, Regole } from './tipi';

/** Minuti "della sera": le ore prima di mezzogiorno vengono dopo la mezzanotte. */
export function minutiSera(ora: string): number {
  const [h, m] = ora.split(':').map(Number);
  const minuti = h * 60 + m;
  return minuti < 12 * 60 ? minuti + 24 * 60 : minuti;
}

/** Limite per la notte registrata in un giorno; `ieri` è il giorno precedente. */
export function limiteLetto(ieri: Giorno | undefined, r: Regole): string {
  const calcio = r.eccezioneCalcio && ieri?.allenamento?.includes('calcio');
  return calcio ? r.oraLettoDopoCalcio : r.oraLetto;
}

export const orarioRispettato = (aLetto: string, limite: string) =>
  minutiSera(aLetto) <= minutiSera(limite);

/** 50% orario + 50% ore dormite. Se manca una delle due informazioni, quella metà vale 0. */
export function puntiSonno(g: Giorno, ieri: Giorno | undefined, r: Regole): number | null {
  if (g.aLetto === undefined && g.oreSonno === undefined) return null;
  const orario = g.aLetto !== undefined && orarioRispettato(g.aLetto, limiteLetto(ieri, r)) ? 50 : 0;
  const ore = 50 * Math.min((g.oreSonno ?? 0) / r.oreSonno, 1);
  return orario + ore;
}
