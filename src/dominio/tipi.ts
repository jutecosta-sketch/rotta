export type AreaId =
  | 'sonno' | 'dieta' | 'corpo' | 'calcio'
  | 'cervicale' | 'schermo' | 'produttivita' | 'energia';

export const TUTTE_LE_AREE: AreaId[] = [
  'sonno', 'dieta', 'corpo', 'calcio', 'cervicale', 'schermo', 'produttivita', 'energia',
];
export const AREE_PUNTEGGIO = ['sonno', 'dieta', 'cervicale', 'schermo', 'produttivita'] as const;
export const AREE_STREAK_GIORNO = ['sonno', 'dieta', 'cervicale', 'schermo'] as const;
export const AREE_SETTIMANALI = ['corpo', 'calcio'] as const;

export type AreaPunteggio = (typeof AREE_PUNTEGGIO)[number];
export type AreaStreakGiorno = (typeof AREE_STREAK_GIORNO)[number];
export type AreaSettimanale = (typeof AREE_SETTIMANALI)[number];

export type EsitoDieta = 'ok' | 'parziale' | 'no' | 'libero';
export type Allenamento = 'corpo' | 'calcio';

/** Un giorno. Il sonno si riferisce alla notte appena passata (da ieri a oggi). */
export interface Giorno {
  data: string; // AAAA-MM-GG
  aLetto?: string; // HH:MM
  oreSonno?: number;
  dieta?: EsitoDieta;
  allenamento?: Allenamento[]; // [] = nessuno
  cervicale?: boolean;
  minutiSchermo?: number;
  priorita?: string[];
  prioritaCompletate?: number;
  energia?: number;
  checkin?: string; // quando è stato salvato il check-in
}

export interface Regole {
  validoDal: string;
  oraLetto: string;
  oraLettoDopoCalcio: string;
  eccezioneCalcio: boolean;
  oreSonno: number;
  maxSchermo: number;
  zeroSchermo: number;
  corpoSettimana: number;
  calcioMin: number;
  calcioMax: number;
  cervicaleGiorni: number;
  jollySettimana: number;
  pesi: Record<AreaPunteggio, number>;
  attive: Record<AreaId, boolean>;
}

export interface Vacanza {
  id?: number;
  dal: string;
  al: string;
  aree: AreaId[];
}

export interface Misura {
  settimana: string; // lunedì
  data: string;
  pesoKg?: number;
  vitaCm?: number;
}

export interface Impostazioni {
  id: 'app';
  nomeApp: string;
  tema: 'scuro' | 'chiaro';
  nomi: Record<AreaId, string>;
  /** Giorni abituali di calcio (0 = lunedì), facoltativi. */
  giorniCalcio: number[];
}

export type AreaFocus = Exclude<AreaId, 'energia'>;
export type ObiettivoAdattabile = 'oraLetto' | 'maxSchermo' | 'cervicaleGiorni' | 'corpoSettimana';

export interface Proposta {
  obiettivo: ObiettivoAdattabile;
  da: number | string;
  a: number | string;
  verso: 'alza' | 'abbassa';
}

export interface Decisione extends Proposta {
  accettata: boolean;
}

export interface Riepilogo {
  punteggio: number | null;
  punteggioPrecedente: number | null;
  migliore: AreaFocus | null;
  debole: AreaFocus | null;
  obiettivi: { area: AreaFocus; fatto: number; su: number; raggiunto: boolean }[];
  vita: { valore: number; delta: number | null } | null;
  peso: { valore: number; delta: number | null } | null;
}

export interface Revisione {
  settimana: string; // lunedì della settimana rivista
  salvataIl: string;
  focus: AreaFocus;
  riepilogo: Riepilogo;
  decisioni: Decisione[];
}

export interface Dati {
  giorni: Giorno[];
  misure: Misura[];
  vacanze: Vacanza[];
  regole: Regole[];
  impostazioni: Impostazioni;
  revisioni: Revisione[];
}
