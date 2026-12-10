import { describe, expect, it } from 'vitest';
import { buona, cattiva, data, settimana, VACANZA } from '../coach/fixture';
import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE } from '../predefiniti';
import { passi, segnaRoutine } from '../routine';
import { scoperte } from '../coach/scoperte';
import { avvia, faseDopo, ferma, orologio, restante, riprendi, scaduto, sessioneDa } from '../timer';
import type { Dati, Giorno } from '../tipi';
import { BADGE, badgeNuovi } from './badge';
import { XP } from './config';
import { livelloDa, xpPerSalire } from './livelli';
import { progresso, proposteSfide, sfidaDa, siPuoScegliere } from './sfide';
import { contestoDa, guadagni, totaleXp } from './xp';

export const dati = (giorni: Giorno[], extra: Partial<Dati> = {}): Dati => ({
  giorni, misure: [], vacanze: [], regole: [REGOLE_PREDEFINITE], impostazioni: IMPOSTAZIONI_PREDEFINITE,
  revisioni: [], xp: [], badge: [], sfide: [], focus: [], ...extra,
});
const settimane = (n: number) => Array.from({ length: n }, (_, i) => settimana(i, buona)).flat();
const ids = (d: Dati, oggi: string) => badgeNuovi(d, oggi).map((b) => b.id);

describe('livelli', () => {
  it('ogni livello costa circa il 15% in più', () => {
    expect(xpPerSalire(1)).toBe(100);
    expect(xpPerSalire(2)).toBe(115);
    expect(livelloDa(0)).toMatchObject({ livello: 1, nome: 'Mozzo' });
    expect(livelloDa(100)).toMatchObject({ livello: 2, nelLivello: 0 });
    expect(livelloDa(100000).nome).toBe('Ammiraglio');
  });
});

describe('XP', () => {
  it('conta anche il passato, senza doppioni', () => {
    const v = guadagni(dati(settimane(2)), data(1, 6));
    expect(new Set(v.map((x) => x.chiave)).size).toBe(v.length);
    expect(v.filter((x) => x.chiave.startsWith('checkin:'))).toHaveLength(14);
    expect(v.find((x) => x.chiave === 'streak:cervicale:14')?.punti).toBe(XP.streak[14]);
    expect(v.find((x) => x.chiave === `sett:corpo:${data(0, 0)}`)?.data).toBe(data(0, 0));
  });
  it('una giornata storta non toglie nulla', () => {
    const prima = totaleXp(guadagni(dati(settimane(1)), data(0, 6)));
    const dopo = totaleXp(guadagni(dati([...settimane(1), ...settimana(1, cattiva)]), data(1, 6)));
    expect(dopo).toBeGreaterThan(prima);
  });
  it('le sessioni focus hanno un tetto giornaliero', () => {
    const focus = Array.from({ length: 12 }, (_, i) => ({ inizio: i, data: data(0, 0), minuti: 25 }));
    expect(guadagni(dati([], { focus }), data(0, 0))).toHaveLength(XP.focusMassimoAlGiorno);
  });
});

describe('badge', () => {
  it('sono almeno 15, con id unici', () => {
    expect(BADGE.length).toBeGreaterThanOrEqual(15);
    expect(new Set(BADGE.map((b) => b.id)).size).toBe(BADGE.length);
  });
  it('si sbloccano con la data giusta, una volta sola', () => {
    const d = dati(settimane(1));
    const nuovi = badgeNuovi(d, data(0, 6));
    expect(nuovi).toContainEqual({ id: 'notti-7', data: data(0, 6) });
    expect(nuovi).toContainEqual({ id: 'schermo-settimana', data: data(0, 6) });
    expect(badgeNuovi({ ...d, badge: nuovi }, data(0, 6))).toEqual([]);
  });
  it('4 settimane di corpo libero e 30 giorni di cervicale e dieta', () => {
    expect(ids(dati(settimane(5)), data(4, 6))).toEqual(
      expect.arrayContaining(['corpo-4', 'cervicale-30', 'dieta-mese', 'calcio-4']),
    );
    expect(ids(dati(settimane(3)), data(2, 6))).not.toContain('corpo-4');
  });
  it('la vacanza non interrompe il mese di dieta', () => {
    const giorni = [0, 2, 3, 4, 5].flatMap((i) => settimana(i, buona));
    expect(ids(dati(giorni, { vacanze: [VACANZA] }), data(5, 6))).toContain('dieta-mese');
    expect(ids(dati(giorni), data(5, 6))).not.toContain('dieta-mese');
  });
  it('il record si sblocca solo superando un valore precedente', () => {
    const misura = (n: number, v: number) => ({ settimana: data(n, 0), data: data(n, 6), record: { Trazioni: v } });
    expect(ids(dati([], { misure: [misura(0, 8)] }), data(1, 6))).not.toContain('record');
    expect(ids(dati([], { misure: [misura(0, 8), misura(1, 9)] }), data(1, 6))).toContain('record');
  });
});

describe('sfide', () => {
  const c = (giorni: Giorno[]) => contestoDa(dati(giorni));

  it('si sceglie solo lunedì o martedì e una volta', () => {
    expect(siPuoScegliere(data(1, 1), [])).toBe(true);
    expect(siPuoScegliere(data(1, 2), [])).toBe(false);
    expect(siPuoScegliere(data(1, 0), [{ settimana: data(1, 0), sfida: null }])).toBe(false);
  });
  it('propone 3 aree diverse, la prima sulla più debole', () => {
    const settimanaScorsa = settimana(0, (i) => ({ ...buona(i), cervicale: false }));
    const p = proposteSfide(data(1, 0), c(settimanaScorsa), []);
    expect(p).toHaveLength(3);
    expect(p[0].area).toBe('cervicale');
    expect(new Set(p.map((s) => s.area)).size).toBe(3);
  });
  it('completata dà XP bonus e badge', () => {
    const d = dati(settimana(0, buona), { sfide: [{ settimana: data(0, 0), sfida: 'cervicale-7' }] });
    expect(guadagni(d, data(0, 6))).toContainEqual({ chiave: `sfida:${data(0, 0)}`, data: data(0, 0), punti: XP.sfida });
    expect(ids(d, data(0, 6))).toContain('sfida-1');
  });
  it('la domanda nuova conta solo i sì', () => {
    const giorni = settimana(0, (i) => ({ sfida: i < 4 }));
    expect(progresso(sfidaDa('telefono-mattino')!, data(0, 0), c(giorni))).toMatchObject({ fatti: 4, completata: false });
  });
});

describe('routine guidata', () => {
  it('sdoppia gli esercizi con due lati', () => {
    const p = passi([{ id: '1', nome: 'Collo', secondi: 30, lati: true }, { id: '2', nome: 'Mento', ripetizioni: 10, lati: false }]);
    expect(p.map((x) => x.lato)).toEqual(['destra', 'sinistra', undefined]);
  });
  it('segna il check-in senza perdere il resto', () => {
    expect(segnaRoutine('cervicale', undefined)).toEqual({ cervicale: true });
    expect(segnaRoutine('corpo', { data: data(0, 0), allenamento: ['calcio'] })).toEqual({ allenamento: ['calcio', 'corpo'] });
  });
});

describe('timer focus', () => {
  const config = IMPOSTAZIONI_PREDEFINITE.timer;
  const t0 = new Date(2026, 2, 2, 10, 0).getTime();
  const min = 60_000;

  it('si calcola dall’orario, anche dopo molto tempo', () => {
    const t = avvia('lavoro', config, t0, 'Studio');
    expect(restante(t, t0 + 10 * min)).toBe(15 * min);
    expect(scaduto(t, t0 + 600 * min)).toBe(true);
    expect(sessioneDa(t)).toEqual({ inizio: t0, data: '2026-03-02', minuti: 25, priorita: 'Studio' });
  });
  it('in pausa il tempo non scorre', () => {
    const fermo = ferma(avvia('lavoro', config, t0), t0 + 5 * min);
    expect(restante(fermo, t0 + 60 * min)).toBe(20 * min);
    expect(scaduto(fermo, t0 + 60 * min)).toBe(false);
    expect(restante(riprendi(fermo, t0 + 60 * min), t0 + 70 * min)).toBe(10 * min);
  });
  it('pausa lunga ogni quattro sessioni', () => {
    expect(faseDopo('lavoro', 3, config)).toBe('pausa');
    expect(faseDopo('lavoro', 4, config)).toBe('pausaLunga');
    expect(faseDopo('pausa', 4, config)).toBe('lavoro');
    expect(orologio(65_000)).toBe('1:05');
  });
  it('entra nei collegamenti del coach', () => {
    const giorni = [...settimana(0, buona), ...settimana(1, cattiva)];
    const focus = settimana(0, buona).map((g, i) => ({ inizio: i, data: g.data, minuti: 50 }));
    const trovate = scoperte(contestoDa(dati(giorni)), focus).map((x) => x.id);
    expect(trovate).toEqual(expect.arrayContaining(['sonno-focus', 'focus-priorita']));
  });
});
