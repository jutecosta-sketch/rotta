import { aggiungiGiorni, intervallo, lunedi } from '../date';
import { punteggioGiorno, type Contesto } from '../punteggio';
import { inPausa } from '../regole';
import { andamentoStreak, obiettivoSettimanale, riuscito, sessioniSettimana } from '../streak';
import type { AreaId, AreaSettimanale, Dati } from '../tipi';
import { completate } from './sfide';
import { contestoDa } from './xp';

interface Fatti {
  dati: Dati;
  oggi: string;
  c: Contesto;
  registrati: string[]; // date con check-in, in ordine
  giorni: string[]; // tutte le date dal primo check-in a oggi
}

export interface Badge {
  id: string;
  nome: string;
  descrizione: string; // come ottenerlo
  icona: AreaId | 'coppa' | 'fiamma' | 'scintilla' | 'spunta';
  /** Data in cui la condizione è stata soddisfatta la prima volta, o null. */
  quando: (f: Fatti) => string | null;
}

const ennesimo = (date: string[], n: number) => [...date].sort()[n - 1] ?? null;

/** Prima data in cui `vale` è vero per n giorni di fila; i giorni in pausa si saltano. */
function diFila(f: Fatti, area: AreaId, n: number, vale: (d: string) => boolean): string | null {
  let conta = 0;
  for (const d of f.giorni) {
    if (inPausa(area, d, f.c.vacanze)) continue;
    conta = vale(d) ? conta + 1 : d === f.oggi ? conta : 0;
    if (conta >= n) return d;
  }
  return null;
}

function settimaneDiFila(f: Fatti, area: AreaSettimanale, n: number): string | null {
  if (!f.giorni.length) return null;
  let conta = 0;
  for (let s = lunedi(f.giorni[0]); s <= f.oggi; s = aggiungiGiorni(s, 7)) {
    const settimana = intervallo(s, aggiungiGiorni(s, 6));
    if (sessioniSettimana(area, s, f.c) >= obiettivoSettimanale(area, s, f.c)) conta++;
    else if (!settimana.some((d) => inPausa(area, d, f.c.vacanze)) && settimana[6] < f.oggi) conta = 0;
    if (conta >= n) return settimana.filter((d) => d <= f.oggi).at(-1)!;
  }
  return null;
}

const streakRaggiunta = (f: Fatti, area: 'sonno' | 'cervicale', n: number) =>
  andamentoStreak(area, f.oggi, f.c).find((p) => p.giorni >= n)?.data ?? null;

/** Prima settimana (lun-dom) con tutti i 7 giorni sotto il limite schermo. */
function settimanaSchermo(f: Fatti): string | null {
  for (const d of f.registrati) {
    if (lunedi(d) !== d) continue;
    const settimana = intervallo(d, aggiungiGiorni(d, 6));
    if (settimana.every((x) => !inPausa('schermo', x, f.c.vacanze) && riuscito('schermo', x, f.c))) return settimana[6];
  }
  return null;
}

export function primoRecord(dati: Dati): string | null {
  const massimi: Record<string, number> = {};
  for (const m of [...dati.misure].sort((a, b) => a.settimana.localeCompare(b.settimana))) {
    for (const [nome, v] of Object.entries(m.record ?? {})) {
      if (massimi[nome] !== undefined && v > massimi[nome]) return m.data;
      massimi[nome] = Math.max(massimi[nome] ?? 0, v);
    }
  }
  return null;
}

export const BADGE: Badge[] = [
  { id: 'primo-checkin', nome: 'Si salpa', descrizione: 'Completa il primo check-in.', icona: 'spunta',
    quando: (f) => ennesimo(f.registrati, 1) },
  { id: 'checkin-7', nome: 'Settimana di bordo', descrizione: 'Fai il check-in 7 giorni di fila.', icona: 'spunta',
    quando: (f) => diFila(f, 'energia', 7, (d) => !!f.c.giorni.get(d)?.checkin) },
  { id: 'checkin-30', nome: 'Diario pieno', descrizione: 'Completa 30 check-in.', icona: 'spunta',
    quando: (f) => ennesimo(f.registrati, 30) },
  { id: 'notti-7', nome: 'Sette notti', descrizione: '7 notti di fila a letto entro l’orario, senza jolly.', icona: 'sonno',
    quando: (f) => diFila(f, 'sonno', 7, (d) => riuscito('sonno', d, f.c)) },
  { id: 'sonno-30', nome: 'Orologio svizzero', descrizione: 'Streak del sonno di 30 giorni.', icona: 'sonno',
    quando: (f) => streakRaggiunta(f, 'sonno', 30) },
  { id: 'corpo-4', nome: 'Costanza di ferro', descrizione: '4 settimane di fila con l’obiettivo corpo libero.', icona: 'corpo',
    quando: (f) => settimaneDiFila(f, 'corpo', 4) },
  { id: 'corpo-12', nome: 'Un trimestre forte', descrizione: '12 settimane di fila con l’obiettivo corpo libero.', icona: 'corpo',
    quando: (f) => settimaneDiFila(f, 'corpo', 12) },
  { id: 'calcio-4', nome: 'Sempre in campo', descrizione: '4 settimane di fila con almeno una partita.', icona: 'calcio',
    quando: (f) => settimaneDiFila(f, 'calcio', 4) },
  { id: 'cervicale-30', nome: 'Testa alta', descrizione: 'Streak cervicale di 30 giorni (jolly ammessi).', icona: 'cervicale',
    quando: (f) => streakRaggiunta(f, 'cervicale', 30) },
  { id: 'cervicale-100', nome: 'Postura d’acciaio', descrizione: 'Streak cervicale di 100 giorni.', icona: 'cervicale',
    quando: (f) => streakRaggiunta(f, 'cervicale', 100) },
  { id: 'schermo-settimana', nome: 'Mare aperto', descrizione: 'Una settimana intera entro il limite di schermo.', icona: 'schermo',
    quando: settimanaSchermo },
  { id: 'dieta-mese', nome: 'Rotta pulita', descrizione: '30 giorni di fila di dieta senza ❌ (vacanze escluse).', icona: 'dieta',
    quando: (f) => diFila(f, 'dieta', 30, (d) => !!f.c.giorni.get(d)?.dieta && f.c.giorni.get(d)!.dieta !== 'no') },
  { id: 'priorita-10', nome: 'Detto, fatto', descrizione: 'Completa tutte e 3 le priorità in 10 giorni.', icona: 'produttivita',
    quando: (f) => ennesimo(f.registrati.filter((d) => f.c.giorni.get(d)!.prioritaCompletate === 3), 10) },
  { id: 'giornata-100', nome: 'Giornata perfetta', descrizione: 'Chiudi un giorno con punteggio 100.', icona: 'scintilla',
    quando: (f) => f.registrati.find((d) => punteggioGiorno(d, f.c) === 100) ?? null },
  { id: 'focus-10', nome: 'Concentrato', descrizione: 'Completa 10 sessioni focus.', icona: 'energia',
    quando: (f) => ennesimo(f.dati.focus.map((s) => s.data), 10) },
  { id: 'focus-50', nome: 'Faro', descrizione: 'Completa 50 sessioni focus.', icona: 'energia',
    quando: (f) => ennesimo(f.dati.focus.map((s) => s.data), 50) },
  { id: 'record', nome: 'Oltre il limite', descrizione: 'Batti un tuo record di ripetizioni.', icona: 'fiamma',
    quando: (f) => primoRecord(f.dati) },
  { id: 'sfida-1', nome: 'Sfida accettata', descrizione: 'Completa la tua prima sfida settimanale.', icona: 'coppa',
    quando: (f) => ennesimo(completate(f.dati.sfide, f.c).map((s) => s.settimana), 1) },
  { id: 'sfide-5', nome: 'Lupo di mare', descrizione: 'Completa 5 sfide settimanali.', icona: 'coppa',
    quando: (f) => ennesimo(completate(f.dati.sfide, f.c).map((s) => s.settimana), 5) },
  { id: 'revisione-4', nome: 'Cartografo', descrizione: 'Conferma 4 revisioni settimanali.', icona: 'coppa',
    quando: (f) => ennesimo(f.dati.revisioni.map((r) => r.settimana), 4) },
];

/** Badge soddisfatti e non ancora registrati. */
export function badgeNuovi(dati: Dati, oggi: string, elenco: Badge[] = BADGE) {
  const registrati = dati.giorni.filter((g) => g.checkin && g.data <= oggi).map((g) => g.data).sort();
  const fatti: Fatti = {
    dati, oggi, registrati, c: contestoDa(dati),
    giorni: registrati.length ? intervallo(registrati[0], oggi) : [],
  };
  const gia = new Set(dati.badge.map((b) => b.id));
  return elenco.flatMap((b) => {
    if (gia.has(b.id)) return [];
    const data = b.quando(fatti);
    return data ? [{ id: b.id, data }] : [];
  });
}
