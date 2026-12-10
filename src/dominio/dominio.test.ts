import { describe, expect, it } from 'vitest';
import { creaBackup, leggiBackup } from './backup';
import { aggiungiGiorni, lunedi, oggiLogico } from './date';
import { puntiDieta } from './dieta';
import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE as R } from './predefiniti';
import { creaContesto, puntiSchermo, punteggioGiorno } from './punteggio';
import { regoleAl } from './regole';
import { limiteLetto, orarioRispettato, puntiSonno } from './sonno';
import { serie } from './statistiche';
import { streakGiornaliera, streakSettimanale } from './streak';
import type { Giorno, Regole, Vacanza } from './tipi';

const LUN = '2026-03-02'; // un lunedì
const g = (n: number, extra: Partial<Giorno> = {}): Giorno => ({
  data: aggiungiGiorni(LUN, n), checkin: 'x', ...extra,
});
const ctx = (giorni: Giorno[], vacanze: Vacanza[] = [], regole: Regole[] = [R]) =>
  creaContesto(giorni, regole, vacanze);

describe('date', () => {
  it('trova il lunedì e attraversa il cambio ora legale', () => {
    expect(lunedi('2026-03-08')).toBe(LUN);
    expect(aggiungiGiorni('2026-03-28', 2)).toBe('2026-03-30');
  });
  it('prima delle 4 vale il giorno prima', () => {
    expect(oggiLogico(new Date(2026, 2, 3, 1, 0))).toBe('2026-03-02');
    expect(oggiLogico(new Date(2026, 2, 3, 9, 0))).toBe('2026-03-03');
  });
});

describe('sonno ed eccezione calcio', () => {
  it('gestisce gli orari dopo mezzanotte', () => {
    expect(orarioRispettato('23:00', '23:00')).toBe(true);
    expect(orarioRispettato('00:00', '23:00')).toBe(false);
    expect(orarioRispettato('00:30', '00:30')).toBe(true);
    expect(orarioRispettato('01:00', '00:30')).toBe(false);
  });
  it('dopo il calcio il limite si sposta, se abilitato', () => {
    const calcio = g(0, { allenamento: ['calcio'] });
    expect(limiteLetto(calcio, R)).toBe('00:30');
    expect(limiteLetto(calcio, { ...R, eccezioneCalcio: false })).toBe('23:00');
    expect(limiteLetto(undefined, R)).toBe('23:00');
  });
  it('metà orario, metà ore', () => {
    expect(puntiSonno(g(0, { aLetto: '23:00', oreSonno: 9 }), undefined, R)).toBe(100);
    expect(puntiSonno(g(0, { aLetto: '23:30', oreSonno: 6 }), undefined, R)).toBe(40);
    expect(puntiSonno(g(0), undefined, R)).toBeNull();
  });
});

describe('pasto libero', () => {
  const c = ctx([g(0, { dieta: 'libero' }), g(3, { dieta: 'libero' }), g(7, { dieta: 'libero' })]);
  it('il primo della settimana vale 100, il secondo 50, poi si ricomincia', () => {
    expect(puntiDieta(g(0).data, c.giorni, [])).toBe(100);
    expect(puntiDieta(g(3).data, c.giorni, [])).toBe(50);
    expect(puntiDieta(g(7).data, c.giorni, [])).toBe(100);
  });
  it('quello fatto in vacanza non consuma il primo', () => {
    const v: Vacanza[] = [{ dal: LUN, al: LUN, aree: ['dieta'] }];
    expect(puntiDieta(g(3).data, c.giorni, v)).toBe(100);
  });
});

describe('punteggio', () => {
  it('schermo: pieno fino al limite, poi lineare', () => {
    expect(puntiSchermo(180, R)).toBe(100);
    expect(puntiSchermo(270, R)).toBe(50);
    expect(puntiSchermo(500, R)).toBe(0);
  });
  const pieno = g(0, { aLetto: '23:00', oreSonno: 8, dieta: 'no', cervicale: true, minutiSchermo: 100 });
  it('senza priorità la produttività è esclusa', () => {
    expect(punteggioGiorno(LUN, ctx([pieno]))).toBe(75);
  });
  it('con priorità non completate conta 0', () => {
    expect(punteggioGiorno(LUN, ctx([{ ...pieno, priorita: ['a'] }]))).toBe(60);
  });
  it('rispetta pesi, vacanze e check-in mancante', () => {
    const regole = [{ ...R, pesi: { ...R.pesi, dieta: 0 } }];
    expect(punteggioGiorno(LUN, ctx([pieno], [], regole))).toBe(100);
    expect(punteggioGiorno(LUN, ctx([pieno], [{ dal: LUN, al: LUN, aree: ['dieta'] }]))).toBe(100);
    expect(punteggioGiorno(LUN, ctx([{ ...pieno, checkin: undefined }]))).toBeNull();
  });
  it('un cambio di obiettivo non riscrive il passato', () => {
    const nuove = { ...R, validoDal: g(1).data, maxSchermo: 60 };
    expect(regoleAl(LUN, [nuove, R]).maxSchermo).toBe(180);
    expect(regoleAl(g(1).data, [nuove, R]).maxSchermo).toBe(60);
  });
});

describe('streak e jolly', () => {
  const si = (n: number) => g(n, { cervicale: true });
  const no = (n: number) => g(n, { cervicale: false });
  const streak = (giorni: Giorno[], oggi: number, v: Vacanza[] = []) =>
    streakGiornaliera('cervicale', g(oggi).data, ctx(giorni, v));

  it('il jolly salva un giorno, il secondo errore azzera', () => {
    expect(streak([si(0), si(1), no(2), si(3)], 3)).toEqual({ giorni: 3, jollyRimasti: 0 });
    expect(streak([si(0), no(1), no(2), si(3)], 3).giorni).toBe(1);
  });
  it('il jolly si ricarica ogni lunedì', () => {
    const giorni = [si(0), si(1), si(2), si(3), si(4), no(5), si(6), no(7), si(8)];
    expect(streak(giorni, 8)).toEqual({ giorni: 7, jollyRimasti: 0 });
    expect(streak([si(5), no(6), si(7)], 7)).toEqual({ giorni: 2, jollyRimasti: 1 });
  });
  it('oggi senza check-in non conta, ieri senza check-in sì', () => {
    expect(streak([si(0), si(1)], 2)).toEqual({ giorni: 2, jollyRimasti: 1 });
    expect(streak([si(0), si(1)], 3)).toEqual({ giorni: 2, jollyRimasti: 0 });
  });
  it('i giorni di vacanza non contano', () => {
    const v: Vacanza[] = [{ dal: g(1).data, al: g(3).data, aree: ['cervicale'] }];
    expect(streak([si(0), si(4)], 4, v)).toEqual({ giorni: 2, jollyRimasti: 1 });
  });
  it('sonno: usa il limite del calcio e ignora le ore', () => {
    const c = ctx([g(0, { aLetto: '22:30', allenamento: ['calcio'] }), g(1, { aLetto: '00:30', oreSonno: 5 })]);
    expect(streakGiornaliera('sonno', g(1).data, c).giorni).toBe(2);
  });
});

describe('streak settimanali', () => {
  const cl = (n: number) => g(n, { allenamento: ['corpo'] });
  it('conta le settimane riuscite, quella in corso non azzera', () => {
    const c = ctx([cl(0), cl(1), cl(2), cl(7), cl(8), cl(9), cl(14)]);
    expect(streakSettimanale('corpo', g(15).data, c)).toBe(2);
    expect(streakSettimanale('corpo', g(21).data, c)).toBe(0);
  });
  it('una settimana con pausa non azzera', () => {
    const v: Vacanza[] = [{ dal: g(7).data, al: g(8).data, aree: ['corpo'] }];
    expect(streakSettimanale('corpo', g(15).data, ctx([cl(0), cl(1), cl(2), cl(14)], v))).toBe(1);
  });
});

describe('statistiche e backup', () => {
  it('serie lunga quanto richiesto, con buchi nulli', () => {
    const s = serie(g(2).data, 7, ctx([g(0, { oreSonno: 7 })]));
    expect(s).toHaveLength(7);
    expect(s.map((x) => x.oreSonno).filter((x) => x !== null)).toEqual([7]);
  });
  it('esporta e reimporta senza perdite', () => {
    const dati = { giorni: [g(0)], misure: [], vacanze: [], regole: [R], impostazioni: IMPOSTAZIONI_PREDEFINITE, revisioni: [], xp: [], badge: [], sfide: [], focus: [] };
    expect(leggiBackup(creaBackup(dati))).toEqual(dati);
  });
  it('rifiuta file estranei', () => {
    expect(() => leggiBackup('ciao')).toThrow();
    expect(() => leggiBackup('{"app":"altro"}')).toThrow();
  });
});
