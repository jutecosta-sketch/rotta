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
  sfida?: boolean; // risposta alla domanda della sfida attiva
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
  record?: Record<string, number>; // massimo di ripetizioni per esercizio
}

export interface Impostazioni {
  id: 'app';
  nomeApp: string;
  tema: 'scuro' | 'chiaro';
  nomi: Record<AreaId, string>;
  /** Giorni abituali di calcio (0 = lunedì), facoltativi. */
  giorniCalcio: number[];
  routine: Record<TipoRoutine, Esercizio[]>;
  eserciziRecord: string[];
  timer: ConfigTimer;
  timerAttivo: TimerAttivo | null;
  faseTimer: FaseTimer; // la prossima fase proposta
  livelloVisto: number;
}

export type TipoRoutine = 'cervicale' | 'corpo';

export interface Esercizio {
  id: string;
  nome: string;
  secondi?: number;
  ripetizioni?: number;
  lati: boolean; // da fare a destra e a sinistra
}

export interface ConfigTimer {
  lavoro: number; // minuti
  pausa: number;
  pausaLunga: number;
  ogni: number; // pausa lunga ogni N sessioni
}

export type FaseTimer = 'lavoro' | 'pausa' | 'pausaLunga';

export interface TimerAttivo {
  fase: FaseTimer;
  inizio: number; // timestamp in ms, spostato in avanti dopo una pausa
  durata: number; // ms
  fermoA?: number; // se in pausa
  priorita?: string;
}

export interface VoceXp {
  chiave: string; // unica: lo stesso guadagno non si ripete
  data: string;
  punti: number;
}

export interface BadgeSbloccato {
  id: string;
  data: string;
}

export interface SceltaSfida {
  settimana: string; // lunedì
  sfida: string | null; // null = nessuna
}

export interface SessioneFocus {
  inizio: number;
  data: string;
  minuti: number;
  priorita?: string;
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
  xp: VoceXp[];
  badge: BadgeSbloccato[];
  sfide: SceltaSfida[];
  focus: SessioneFocus[];
}
