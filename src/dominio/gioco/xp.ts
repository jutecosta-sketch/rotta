import { aggiungiGiorni, lunedi } from '../date';
import { puntiArea, type Contesto } from '../punteggio';
import { inPausa } from '../regole';
import { andamentoStreak, obiettivoSettimanale, riuscito, sessioniSettimana } from '../streak';
import { AREE_SETTIMANALI, AREE_STREAK_GIORNO, type Dati, type VoceXp } from '../tipi';
import { XP } from './config';
import { completate } from './sfide';

export const contestoDa = (d: Dati): Contesto => ({
  giorni: new Map(d.giorni.map((g) => [g.data, g])),
  regole: d.regole,
  vacanze: d.vacanze,
});

/**
 * Tutti i guadagni che risultano dai dati, anche quelli del passato.
 * Chi chiama registra solo le chiavi che non ha già.
 */
export function guadagni(dati: Dati, oggi: string): VoceXp[] {
  const c = contestoDa(dati);
  const out: VoceXp[] = [];
  const da = (chiave: string, data: string, punti: number) => out.push({ chiave, data, punti });
  const registrati = dati.giorni.filter((g) => g.checkin && g.data <= oggi).map((g) => g.data).sort();

  for (const data of registrati) {
    da(`checkin:${data}`, data, XP.checkin);
    for (const area of AREE_STREAK_GIORNO) {
      if (!inPausa(area, data, c.vacanze) && riuscito(area, data, c)) da(`ob:${area}:${data}`, data, XP.obiettivoGiornaliero);
    }
    if (puntiArea('produttivita', data, c) === 100) da(`ob:produttivita:${data}`, data, XP.obiettivoGiornaliero);
  }

  if (registrati.length) {
    for (let s = lunedi(registrati[0]); s <= oggi; s = aggiungiGiorni(s, 7)) {
      for (const area of AREE_SETTIMANALI) {
        if (sessioniSettimana(area, s, c) >= obiettivoSettimanale(area, s, c)) da(`sett:${area}:${s}`, s, XP.obiettivoSettimanale);
      }
    }
  }

  // ogni traguardo di streak si premia una volta per area
  for (const area of AREE_STREAK_GIORNO) {
    const passi = andamentoStreak(area, oggi, c);
    for (const [soglia, punti] of Object.entries(XP.streak)) {
      const primo = passi.find((p) => p.giorni >= Number(soglia));
      if (primo) da(`streak:${area}:${soglia}`, primo.data, punti);
    }
  }

  for (const r of dati.revisioni) da(`revisione:${r.settimana}`, r.settimana, XP.revisione);

  for (const s of completate(dati.sfide, c)) da(`sfida:${s.settimana}`, s.settimana, XP.sfida);

  const perGiorno = new Map<string, number>();
  for (const s of dati.focus) perGiorno.set(s.data, (perGiorno.get(s.data) ?? 0) + 1);
  for (const [data, quante] of perGiorno) {
    for (let n = 1; n <= Math.min(quante, XP.focusMassimoAlGiorno); n++) da(`focus:${data}:${n}`, data, XP.focus);
  }
  return out;
}

export const totaleXp = (voci: VoceXp[]) => voci.reduce((somma, v) => somma + v.punti, 0);
