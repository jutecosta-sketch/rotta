import Dexie, { type EntityTable } from 'dexie';
import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE } from '../dominio/predefiniti';
import type { Dati, Giorno, Impostazioni, Misura, Regole, Vacanza } from '../dominio/tipi';

export const db = new Dexie('rotta') as Dexie & {
  giorni: EntityTable<Giorno, 'data'>;
  misure: EntityTable<Misura, 'settimana'>;
  vacanze: EntityTable<Vacanza, 'id'>;
  regole: EntityTable<Regole, 'validoDal'>;
  impostazioni: EntityTable<Impostazioni, 'id'>;
};

// Per estendere lo schema (fasi 2 e 3): NON modificare la versione 1,
// aggiungi db.version(2).stores({...}).upgrade(tx => ...) e aggiorna VERSIONE_SCHEMA in dominio/backup.ts.
db.version(1).stores({
  giorni: 'data',
  misure: 'settimana',
  vacanze: '++id, dal, al',
  regole: 'validoDal',
  impostazioni: 'id',
});

db.on('populate', (tx) => {
  tx.table('regole').add(REGOLE_PREDEFINITE);
  tx.table('impostazioni').add(IMPOSTAZIONI_PREDEFINITE);
});

export async function leggiTutto(): Promise<Dati> {
  const [giorni, misure, vacanze, regole, impostazioni] = await Promise.all([
    db.giorni.toArray(),
    db.misure.toArray(),
    db.vacanze.toArray(),
    db.regole.toArray(),
    db.impostazioni.get('app'),
  ]);
  return { giorni, misure, vacanze, regole, impostazioni: impostazioni ?? IMPOSTAZIONI_PREDEFINITE };
}

export async function salvaGiorno(data: string, modifiche: Partial<Giorno>) {
  await db.transaction('rw', db.giorni, async () => {
    const attuale = await db.giorni.get(data);
    await db.giorni.put({ ...attuale, ...modifiche, data });
  });
}

/** Sostituisce tutti i dati con quelli del backup. */
export async function ripristina(dati: Dati) {
  const tabelle = [db.giorni, db.misure, db.vacanze, db.regole, db.impostazioni];
  await db.transaction('rw', tabelle, async () => {
    await Promise.all(tabelle.map((t) => t.clear()));
    await db.giorni.bulkPut(dati.giorni);
    await db.misure.bulkPut(dati.misure);
    await db.vacanze.bulkPut(dati.vacanze);
    await db.regole.bulkPut(dati.regole);
    await db.impostazioni.put(dati.impostazioni);
  });
}
