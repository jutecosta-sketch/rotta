import { describe, expect, it } from 'vitest';
import { creaBackup, leggiBackup } from '../backup';
import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE as R } from '../predefiniti';
import { creaContesto } from '../punteggio';
import { applicaModifica, regoleAl } from '../regole';
import type { Giorno, Revisione, Vacanza } from '../tipi';
import { proposte } from './adattamento';
import { buona, cattiva, conCalcio, data, settimana, situazione, VACANZA } from './fixture';
import { focusDelGiorno } from './focus';
import { REGOLE_COACH } from './regole';
import { focusAttivo, riepilogo, settimanaDaRivedere } from './revisione';
import { scoperte } from './scoperte';

const ctx = (giorni: Giorno[], vacanze: Vacanza[] = []) => creaContesto(giorni, [R], vacanze);
const scatta = (id: string, s: ReturnType<typeof situazione>) =>
  REGOLE_COACH.find((r) => r.id === id)!.valuta(s);

describe('focus del giorno', () => {
  it('ha 3-4 varianti per regola e messaggi brevi', () => {
    for (const r of REGOLE_COACH) {
      expect(r.testi.length).toBeGreaterThanOrEqual(3);
      expect(r.testi.length).toBeLessThanOrEqual(4);
      for (const t of r.testi) expect(t.length).toBeLessThanOrEqual(100);
    }
  });

  it('cervicale senza jolly batte tutto', () => {
    const giorni = settimana(0, buona, 4);
    giorni[3].cervicale = false; // jolly usato
    const f = focusDelGiorno(situazione(giorni, data(0, 4)))!;
    expect(f.id).toBe('cervicale-streak');
    expect(f.testo).toContain('3');
  });

  it('giovedì con 0/3 avvisa che serve allenarsi', () => {
    const s = situazione(settimana(0, () => ({ allenamento: [] }), 3), data(0, 3));
    expect(scatta('allenamento-rischio', s)).toMatchObject({ mancanti: 3, giorni: 4 });
  });

  it('non propone corpo libero con calcio oggi o ieri se ci sono alternative', () => {
    const vuoti = settimana(0, () => ({ allenamento: [] }), 1);
    // martedì, calcio abituale oggi: restano abbastanza giorni liberi
    expect(scatta('allenamento-rischio', situazione(vuoti, data(0, 1), { giorniCalcio: [1] }))).toBeNull();
    // venerdì dopo il calcio, ma servono 3 sessioni in 3 giorni: nessuna alternativa
    const giorni = settimana(0, (i) => ({ allenamento: i === 3 ? ['calcio'] : [] }), 4);
    expect(scatta('allenamento-rischio', situazione(giorni, data(0, 4)))).toMatchObject({ mancanti: 3 });
  });

  it('obiettivo non più raggiungibile: messaggio di recupero', () => {
    const s = situazione(settimana(0, () => ({ allenamento: [] }), 5), data(0, 5));
    expect(scatta('allenamento-rischio', s)).toBeNull();
    expect(scatta('allenamento-recupero', s)).not.toBeNull();
  });

  it('sonno: due notti tardi, ma non se è l’eccezione calcio', () => {
    const tardi = settimana(0, () => ({ aLetto: '23:45' }), 3);
    expect(scatta('sonno', situazione(tardi, data(0, 2)))).toEqual({ limite: '23:00' });
    expect(scatta('sonno', situazione(tardi, data(0, 2), { giorniCalcio: [2] }))).toEqual({ limite: '00:30' });
    const calcio = settimana(0, () => ({ aLetto: '00:15', allenamento: ['calcio'] }), 4);
    expect(scatta('sonno', situazione(calcio, data(0, 3)))).toBeNull();
  });

  it('il pasto libero non fa mai scattare la dieta', () => {
    expect(scatta('dieta', situazione(settimana(0, () => ({ dieta: 'libero' }), 4), data(0, 3)))).toBeNull();
    expect(scatta('dieta', situazione(settimana(0, cattiva, 4), data(0, 3)))).toEqual({ n: 2 });
  });

  it('schermo e priorità del mattino', () => {
    const s = situazione(settimana(0, cattiva, 5), data(0, 5));
    expect(scatta('schermo', s)).toEqual({ media: 260, max: 180 });
    expect(scatta('priorita', s)).not.toBeNull();
    expect(scatta('priorita', { ...s, ora: 15 })).toBeNull();
  });

  it('se va tutto bene il rinforzo è specifico', () => {
    const f = focusDelGiorno(situazione(settimana(0, buona), data(0, 6), { ora: 15 }))!;
    expect(f.id).toMatch(/^positivo/);
    expect(f.testo).toMatch(/\d/);
  });

  it('l’area focus sale di priorità e le varianti ruotano', () => {
    const s = situazione(settimana(0, cattiva, 4), data(0, 4), { ora: 15 });
    const senza = focusDelGiorno(s)!;
    expect(senza.id).toBe('allenamento-rischio');
    expect(focusDelGiorno({ ...s, focus: 'sonno' })!.id).toBe('sonno');
    const r = REGOLE_COACH.filter((x) => x.id === 'avvio');
    expect(focusDelGiorno(situazione([], data(0, 0)), r)!.testo).not.toBe(focusDelGiorno(situazione([], data(0, 1)), r)!.testo);
  });

  it('con tutto in vacanza non scattano avvisi', () => {
    const s = situazione(settimana(0, cattiva), data(1, 3), { vacanze: [VACANZA] });
    for (const id of ['cervicale-streak', 'allenamento-rischio', 'sonno', 'dieta', 'schermo', 'priorita', 'calcio']) {
      expect(scatta(id, s)).toBeNull();
    }
  });
});

describe('scoperte', () => {
  const misti = [...settimana(0, buona), ...settimana(1, cattiva), ...settimana(2, buona)];

  it('servono almeno 14 giorni', () => {
    expect(scoperte(ctx(settimana(0, buona)))).toEqual([]);
  });
  it('trova differenze con gruppi da almeno 5 giorni, senza parlare di cause', () => {
    const trovate = scoperte(ctx(misti));
    expect(trovate.map((x) => x.id)).toEqual(expect.arrayContaining(['sonno-energia', 'schermo-letto', 'cervicale-energia']));
    for (const t of trovate) expect(t.testo).toMatch(/^Ne/);
    for (const t of trovate) expect(t.testo).not.toMatch(/perché|causa|grazie/i);
  });
  it('tace se la differenza è piccola o un gruppo è troppo piccolo', () => {
    expect(scoperte(ctx([...settimana(0, buona), ...settimana(1, buona)]))).toEqual([]);
  });
});

describe('revisione settimanale', () => {
  it('è disponibile da domenica sera a lunedì', () => {
    expect(settimanaDaRivedere(data(0, 6), 12)).toBeNull();
    expect(settimanaDaRivedere(data(0, 6), 19)).toBe(data(0, 0));
    expect(settimanaDaRivedere(data(0, 6), 1)).toBe(data(0, 0));
    expect(settimanaDaRivedere(data(1, 0), 9)).toBe(data(0, 0));
    expect(settimanaDaRivedere(data(1, 1), 9)).toBeNull();
  });

  it('confronta con la settimana prima e dà peso alla vita', () => {
    const misure = [
      { settimana: data(0, 0), data: data(0, 6), pesoKg: 78, vitaCm: 86 },
      { settimana: data(1, 0), data: data(1, 6), pesoKg: 78.4, vitaCm: 85 },
    ];
    const r = riepilogo(data(1, 0), ctx([...settimana(0, cattiva), ...settimana(1, buona)]), misure);
    expect(r.punteggio).toBeGreaterThan(r.punteggioPrecedente!);
    expect(r.vita).toEqual({ valore: 85, delta: -1 });
    expect(r.peso).toEqual({ valore: 78.4, delta: 0.4 });
    expect(r.obiettivi.find((o) => o.area === 'corpo')).toMatchObject({ fatto: 3, su: 3, raggiunto: true });
  });

  it('propone come focus l’area più debole', () => {
    const r = riepilogo(data(0, 0), ctx(settimana(0, conCalcio)), []);
    expect(r.debole).toBe('corpo');
    expect(r.obiettivi.find((o) => o.area === 'sonno')).toMatchObject({ raggiunto: true });
  });

  it('il focus scelto vale la settimana dopo', () => {
    const rev = { settimana: data(0, 0), focus: 'dieta' } as Revisione;
    expect(focusAttivo(data(1, 2), [rev])).toBe('dieta');
    expect(focusAttivo(data(2, 0), [rev])).toBeUndefined();
  });
});

describe('adattamento obiettivi', () => {
  const tre = (p: typeof buona) => [...settimana(0, p), ...settimana(1, p), ...settimana(2, p)];

  it('alza dopo 3 settimane ottime, mai la dieta', () => {
    const p = proposte(data(2, 0), ctx(tre(buona)), []);
    expect(p).toContainEqual({ obiettivo: 'maxSchermo', da: 180, a: 165, verso: 'alza' });
    expect(p).toContainEqual({ obiettivo: 'cervicaleGiorni', da: 5, a: 6, verso: 'alza' });
    expect(p).toContainEqual({ obiettivo: 'oraLetto', da: '23:00', a: '22:45', verso: 'alza' });
    expect(p.map((x) => x.obiettivo).sort()).toEqual(['cervicaleGiorni', 'corpoSettimana', 'maxSchermo', 'oraLetto']);
  });
  it('abbassa dopo 3 settimane difficili', () => {
    const p = proposte(data(2, 0), ctx(tre(cattiva)), []);
    expect(p).toContainEqual({ obiettivo: 'cervicaleGiorni', da: 5, a: 4, verso: 'abbassa' });
    expect(p).toContainEqual({ obiettivo: 'maxSchermo', da: 180, a: 195, verso: 'abbassa' });
  });
  it('non propone nulla con meno di 3 settimane o dopo una decisione recente', () => {
    expect(proposte(data(1, 0), ctx([...settimana(0, buona), ...settimana(1, buona)]), [])).toEqual([]);
    const decisa = {
      settimana: data(1, 0),
      decisioni: [{ obiettivo: 'maxSchermo', da: 180, a: 165, verso: 'alza', accettata: false }],
    } as Revisione;
    expect(proposte(data(2, 0), ctx(tre(buona)), [decisa]).map((x) => x.obiettivo)).not.toContain('maxSchermo');
  });
  it('la vacanza si salta senza spezzare la serie', () => {
    const giorni = [...settimana(0, buona), ...settimana(2, buona), ...settimana(3, buona)];
    expect(proposte(data(3, 0), ctx(giorni, [VACANZA]), []).length).toBeGreaterThan(0);
  });
  it('una modifica vale dalla data indicata, anche su regole già programmate', () => {
    const programmata = applicaModifica([R], { maxSchermo: 165 }, data(1, 0));
    const elenco = [R, ...programmata];
    const dopo = applicaModifica(elenco, { oreSonno: 8 }, data(0, 2));
    const finale = [R, ...dopo];
    expect(regoleAl(data(0, 3), finale)).toMatchObject({ oreSonno: 8, maxSchermo: 180 });
    expect(regoleAl(data(1, 0), finale)).toMatchObject({ oreSonno: 8, maxSchermo: 165 });
  });
});

describe('backup', () => {
  it('importa anche un backup della versione 1', () => {
    const v1 = {
      app: 'rotta', versioneSchema: 1, giorni: settimana(0, buona), misure: [], vacanze: [], regole: [R],
      impostazioni: { id: 'app', nomeApp: 'Rotta', tema: 'scuro' },
    };
    const dati = leggiBackup(JSON.stringify(v1));
    expect(dati.revisioni).toEqual([]);
    expect(dati.impostazioni.giorniCalcio).toEqual([]);
    expect(dati.giorni).toHaveLength(7);
  });
  it('esporta e reimporta le revisioni', () => {
    const rev = { settimana: data(0, 0), focus: 'cervicale', decisioni: [] } as unknown as Revisione;
    const dati = { giorni: [], misure: [], vacanze: [], regole: [R], impostazioni: IMPOSTAZIONI_PREDEFINITE, revisioni: [rev], xp: [], badge: [], sfide: [], focus: [] };
    expect(leggiBackup(creaBackup(dati)).revisioni).toEqual([rev]);
  });
});
