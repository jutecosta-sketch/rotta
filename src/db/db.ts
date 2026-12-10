import Dexie, { type EntityTable } from 'dexie';
import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE } from '../dominio/predefiniti';
import { aggiungiGiorni } from '../dominio/date';
import { applicaModifica } from '../dominio/regole';
import { faseDopo, scaduto, sessioneDa } from '../dominio/timer';
import type { Dati, Giorno, Impostazioni, Misura, Regole, BadgeSbloccato, Revisione, SceltaSfida, SessioneFocus, Vacanza, VoceXp } from '../dominio/tipi';

export const db = new Dexie('rotta') as Dexie & {
  giorni: EntityTable<Giorno, 'data'>;
  misure: EntityTable<Misura, 'settimana'>;
  vacanze: EntityTable<Vacanza, 'id'>;
  regole: EntityTable<Regole, 'validoDal'>;
  impostazioni: EntityTable<Impostazioni, 'id'>;
  revisioni: EntityTable<Revisione, 'settimana'>;
  xp: EntityTable<VoceXp, 'chiave'>;
  badge: EntityTable<BadgeSbloccato, 'id'>;
  sfide: EntityTable<SceltaSfida, 'settimana'>;
  focus: EntityTable<SessioneFocus, 'inizio'>;
};

// Per estendere lo schema: NON modificare le versioni esistenti,
// aggiungi db.version(4).stores({...}).upgrade(tx => ...) e aggiorna VERSIONE_SCHEMA in dominio/backup.ts.
db.version(1).stores({
  giorni: 'data',
  misure: 'settimana',
  vacanze: '++id, dal, al',
  regole: 'validoDal',
  impostazioni: 'id',
});
// versione 2 (Coach): solo una tabella in più, i dati esistenti restano dove sono
db.version(2).stores({ revisioni: 'settimana' });
// versione 3 (gioco e focus): di nuovo solo tabelle in più
db.version(3).stores({ xp: 'chiave', badge: 'id', sfide: 'settimana', focus: 'inizio, data' });

db.on('populate', (tx) => {
  tx.table('regole').add(REGOLE_PREDEFINITE);
  tx.table('impostazioni').add(IMPOSTAZIONI_PREDEFINITE);
});

export async function leggiTutto(): Promise<Dati> {
  const [giorni, misure, vacanze, regole, impostazioni, revisioni, xp, badge, sfide, focus] = await Promise.all([
    db.giorni.toArray(),
    db.misure.toArray(),
    db.vacanze.toArray(),
    db.regole.toArray(),
    db.impostazioni.get('app'),
    db.revisioni.toArray(),
    db.xp.toArray(),
    db.badge.toArray(),
    db.sfide.toArray(),
    db.focus.toArray(),
  ]);
  // l'unione con i predefiniti copre i campi aggiunti dopo la prima installazione
  return { giorni, misure, vacanze, regole, revisioni, xp, badge, sfide, focus, impostazioni: { ...IMPOSTAZIONI_PREDEFINITE, ...impostazioni } };
}

export async function salvaGiorno(data: string, modifiche: Partial<Giorno>) {
  await db.transaction('rw', db.giorni, async () => {
    const attuale = await db.giorni.get(data);
    await db.giorni.put({ ...attuale, ...modifiche, data });
  });
}

/** Sostituisce tutti i dati con quelli del backup. */
export async function ripristina(dati: Dati) {
  const tabelle = [db.giorni, db.misure, db.vacanze, db.regole, db.impostazioni, db.revisioni, db.xp, db.badge, db.sfide, db.focus];
  await db.transaction('rw', tabelle, async () => {
    await Promise.all(tabelle.map((t) => t.clear()));
    await db.giorni.bulkPut(dati.giorni);
    await db.misure.bulkPut(dati.misure);
    await db.vacanze.bulkPut(dati.vacanze);
    await db.regole.bulkPut(dati.regole);
    await db.impostazioni.put(dati.impostazioni);
    await db.revisioni.bulkPut(dati.revisioni);
    await db.xp.bulkPut(dati.xp);
    await db.badge.bulkPut(dati.badge);
    await db.sfide.bulkPut(dati.sfide);
    await db.focus.bulkPut(dati.focus);
  });
}

/** Modifica gli obiettivi a partire da una data; il passato resta com'era. */
export async function salvaRegole(modifica: Partial<Regole>, dal: string) {
  await db.transaction('rw', db.regole, async () => {
    await db.regole.bulkPut(applicaModifica(await db.regole.toArray(), modifica, dal));
  });
}

/** Salva la revisione e applica, dal lunedì successivo, solo le proposte accettate ora. */
export async function salvaRevisione(revisione: Revisione, applica: boolean) {
  await db.transaction('rw', db.revisioni, db.regole, async () => {
    await db.revisioni.put(revisione);
    const accettate = revisione.decisioni.filter((d) => d.accettata);
    if (applica && accettate.length) {
      await salvaRegole(Object.fromEntries(accettate.map((d) => [d.obiettivo, d.a])), aggiungiGiorni(revisione.settimana, 7));
    }
  });
}

/** Registra solo i guadagni nuovi: ciò che è stato dato non viene mai tolto. */
export async function salvaPremi(xp: VoceXp[], badge: BadgeSbloccato[]) {
  if (!xp.length && !badge.length) return;
  await db.transaction('rw', db.xp, db.badge, async () => {
    await db.xp.bulkPut(xp);
    await db.badge.bulkPut(badge);
  });
}

export const aggiornaImpostazioni = (modifiche: Partial<Impostazioni>) => db.impostazioni.update('app', modifiche);

/** Se il timer è scaduto salva la sessione e propone la fase successiva. Restituisce il timer chiuso. */
export function concludiTimer(adesso: number) {
  return db.transaction('rw', db.impostazioni, db.focus, async () => {
    const imp = { ...IMPOSTAZIONI_PREDEFINITE, ...(await db.impostazioni.get('app')) };
    const t = imp.timerAttivo;
    if (!t || !scaduto(t, adesso)) return null;
    if (t.fase === 'lavoro') await db.focus.put(sessioneDa(t));
    const oggi = sessioneDa(t).data;
    const sessioni = await db.focus.where('data').equals(oggi).count();
    await db.impostazioni.update('app', { timerAttivo: null, faseTimer: faseDopo(t.fase, sessioni, imp.timer) });
    return t;
  });
}
