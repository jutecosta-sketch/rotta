import { IMPOSTAZIONI_PREDEFINITE, REGOLE_PREDEFINITE } from './predefiniti';
import type { Dati } from './tipi';

export const VERSIONE_SCHEMA = 2;

export const creaBackup = (dati: Dati) =>
  JSON.stringify(
    { app: 'rotta', versioneSchema: VERSIONE_SCHEMA, esportatoIl: new Date().toISOString(), ...dati },
    null,
    2,
  );

const eData = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const oggetti = (v: unknown, campo: string): v is Record<string, unknown>[] =>
  Array.isArray(v) && v.every((x) => x !== null && typeof x === 'object' && eData(x[campo]));

/** Controlla il file prima di toccare il database. Lancia un errore leggibile. */
export function leggiBackup(testo: string): Dati {
  let b: any;
  try {
    b = JSON.parse(testo);
  } catch {
    throw new Error('Il file non è un JSON valido.');
  }
  if (b?.app !== 'rotta') throw new Error('Questo file non è un backup di Rotta.');
  if (typeof b.versioneSchema !== 'number' || b.versioneSchema > VERSIONE_SCHEMA)
    throw new Error("Il backup viene da una versione più recente dell'app: aggiornala.");
  if (!oggetti(b.giorni, 'data') || !oggetti(b.misure, 'settimana') ||
      !oggetti(b.vacanze, 'dal') || !oggetti(b.regole, 'validoDal'))
    throw new Error('Il backup è incompleto o danneggiato.');
  // i backup della versione 1 non hanno le revisioni
  const revisioni = b.revisioni ?? [];
  if (!oggetti(revisioni, 'settimana')) throw new Error('Il backup è incompleto o danneggiato.');
  const imp = b.impostazioni ?? {};
  return {
    giorni: b.giorni,
    misure: b.misure,
    vacanze: b.vacanze,
    revisioni,
    regole: b.regole.map((r: any) => ({
      ...REGOLE_PREDEFINITE,
      ...r,
      pesi: { ...REGOLE_PREDEFINITE.pesi, ...r.pesi },
      attive: { ...REGOLE_PREDEFINITE.attive, ...r.attive },
    })),
    impostazioni: {
      ...IMPOSTAZIONI_PREDEFINITE,
      ...imp,
      nomi: { ...IMPOSTAZIONI_PREDEFINITE.nomi, ...imp.nomi },
      id: 'app',
    },
  } as unknown as Dati;
}
