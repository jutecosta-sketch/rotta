import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { REGOLE_PREDEFINITE } from '../dominio/predefiniti';

describe('migrazione alla versione 2', () => {
  it('conserva i dati della versione 1 e aggiunge le revisioni', async () => {
    const v1 = new Dexie('rotta');
    v1.version(1).stores({ giorni: 'data', misure: 'settimana', vacanze: '++id, dal, al', regole: 'validoDal', impostazioni: 'id' });
    await v1.table('giorni').put({ data: '2026-03-02', energia: 4, checkin: 'x' });
    await v1.table('regole').put(REGOLE_PREDEFINITE);
    await v1.table('impostazioni').put({ id: 'app', nomeApp: 'Mia', tema: 'scuro', nomi: {} });
    v1.close();

    const { db, leggiTutto, salvaRevisione } = await import('./db');
    const dati = await leggiTutto();
    expect(db.verno).toBe(3);
    expect(dati.xp).toEqual([]);
    expect(dati.impostazioni.routine.cervicale.length).toBeGreaterThan(0);
    expect(dati.giorni).toHaveLength(1);
    expect(dati.impostazioni).toMatchObject({ nomeApp: 'Mia', giorniCalcio: [] });
    expect(dati.revisioni).toEqual([]);

    // le proposte accettate valgono dal lunedì successivo, quelle rifiutate mai
    await salvaRevisione({
      settimana: '2026-03-02', salvataIl: 'x', focus: 'sonno', riepilogo: {} as never,
      decisioni: [
        { obiettivo: 'maxSchermo', da: 180, a: 165, verso: 'alza', accettata: true },
        { obiettivo: 'cervicaleGiorni', da: 5, a: 6, verso: 'alza', accettata: false },
      ],
    }, true);
    const regole = await db.regole.orderBy('validoDal').toArray();
    expect(regole.at(-1)).toMatchObject({ validoDal: '2026-03-09', maxSchermo: 165, cervicaleGiorni: 5 });
    expect(regole[0].maxSchermo).toBe(180);
  });
});

describe('chiusura del timer', () => {
  it('salva la sessione una sola volta, anche se l’app era chiusa', async () => {
    const { db, concludiTimer, aggiornaImpostazioni } = await import('./db');
    await aggiornaImpostazioni({ timerAttivo: { fase: 'lavoro', inizio: 1000, durata: 1_500_000 } });
    expect(await concludiTimer(2000)).toBeNull();
    expect(await concludiTimer(10_000_000)).not.toBeNull();
    expect(await concludiTimer(10_000_000)).toBeNull();
    expect(await db.focus.count()).toBe(1);
    expect((await db.impostazioni.get('app'))!.faseTimer).toBe('pausa');
  });
});
