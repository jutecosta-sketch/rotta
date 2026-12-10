// Timer Pomodoro: tutto è calcolato dai timestamp, così resta giusto anche ad app chiusa.
import { oggiLogico } from './date';
import type { ConfigTimer, FaseTimer, SessioneFocus, TimerAttivo } from './tipi';

export const avvia = (fase: FaseTimer, config: ConfigTimer, adesso: number, priorita?: string): TimerAttivo => ({
  fase,
  inizio: adesso,
  durata: config[fase] * 60_000,
  priorita: fase === 'lavoro' ? priorita : undefined,
});

export const fineDi = (t: TimerAttivo) => t.inizio + t.durata;
export const restante = (t: TimerAttivo, adesso: number) => Math.max(fineDi(t) - (t.fermoA ?? adesso), 0);
export const scaduto = (t: TimerAttivo, adesso: number) => t.fermoA === undefined && restante(t, adesso) === 0;

export const ferma = (t: TimerAttivo, adesso: number): TimerAttivo => ({ ...t, fermoA: adesso });
export const riprendi = (t: TimerAttivo, adesso: number): TimerAttivo => ({
  ...t,
  inizio: t.inizio + (adesso - (t.fermoA ?? adesso)),
  fermoA: undefined,
});

export const sessioneDa = (t: TimerAttivo): SessioneFocus => ({
  inizio: t.inizio,
  data: oggiLogico(new Date(fineDi(t))),
  minuti: Math.round(t.durata / 60_000),
  priorita: t.priorita,
});

/** Dopo il lavoro una pausa (lunga ogni N sessioni), dopo la pausa di nuovo il lavoro. */
export const faseDopo = (fase: FaseTimer, sessioniOggi: number, config: ConfigTimer): FaseTimer =>
  fase !== 'lavoro' ? 'lavoro' : sessioniOggi % config.ogni === 0 ? 'pausaLunga' : 'pausa';

export const orologio = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
