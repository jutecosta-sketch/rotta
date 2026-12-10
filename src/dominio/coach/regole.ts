// Le regole del focus del giorno. Per aggiungerne una basta un nuovo elemento dell'elenco:
// `valuta` restituisce i valori da inserire nei testi, oppure null se la regola non scatta.
import { aggiungiGiorni, giornoSettimana, intervallo, lunedi } from '../date';
import { puntiArea } from '../punteggio';
import { inPausa } from '../regole';
import { limiteLetto, orarioRispettato } from '../sonno';
import { media } from '../statistiche';
import { sessioniSettimana, streakGiornaliera } from '../streak';
import { AREE_STREAK_GIORNO, type AreaFocus } from '../tipi';
import type { Situazione } from './situazione';

export interface RegolaCoach {
  id: string;
  area: AreaFocus | null;
  priorita: number;
  valuta: (s: Situazione) => Record<string, string | number> | null;
  testi: string[]; // varianti, con segnaposto {nome}
}

const disponibile = (s: Situazione, area: AreaFocus) => s.r.attive[area] && !inPausa(area, s.oggi, s.c.vacanze);

const calcioNelGiorno = (s: Situazione, data: string) =>
  !!s.c.giorni.get(data)?.allenamento?.includes('calcio') ||
  (data >= s.oggi && s.giorniCalcio.includes(giornoSettimana(data)));

/** Quante sessioni di corpo libero mancano e in quanti giorni si possono fare. */
function allenamento(s: Situazione) {
  if (!disponibile(s, 'corpo')) return null;
  const fatte = sessioniSettimana('corpo', s.oggi, s.c);
  const mancanti = s.r.corpoSettimana - fatte;
  // se l'allenamento di oggi è già registrato, oggi non è più disponibile
  if (mancanti <= 0 || s.c.giorni.get(s.oggi)?.allenamento !== undefined) return null;
  const restanti = intervallo(s.oggi, aggiungiGiorni(lunedi(s.oggi), 6)).filter(
    (d) => !inPausa('corpo', d, s.c.vacanze),
  );
  const libero = (d: string) => !calcioNelGiorno(s, d) && !calcioNelGiorno(s, aggiungiGiorni(d, -1));
  // oggi c'è calcio (o c'è stato ieri): si rimanda se gli altri giorni liberi bastano
  if (!libero(s.oggi) && restanti.filter((d) => d !== s.oggi && libero(d)).length >= mancanti) return null;
  return { fatte, mancanti, giorni: restanti.length, obiettivo: s.r.corpoSettimana };
}

export const REGOLE_COACH: RegolaCoach[] = [
  {
    id: 'cervicale-streak',
    area: 'cervicale',
    priorita: 100,
    valuta: (s) => {
      if (!disponibile(s, 'cervicale') || s.c.giorni.get(s.oggi)?.cervicale) return null;
      const { giorni, jollyRimasti } = streakGiornaliera('cervicale', s.oggi, s.c);
      return giorni >= 2 && jollyRimasti === 0 ? { n: giorni } : null;
    },
    testi: [
      'Streak cervicale di {n} giorni e nessun jolly: fai 10 minuti di esercizi oggi.',
      'Oggi la cervicale conta doppio: {n} giorni da difendere. Falli appena puoi.',
      '{n} giorni di fila sul collo e sulla postura. Metti un timer e proteggili.',
      'Niente jolly rimasti: bastano pochi esercizi per tenere viva la serie di {n} giorni.',
    ],
  },
  {
    id: 'allenamento-rischio',
    area: 'corpo',
    priorita: 90,
    valuta: (s) => {
      const a = allenamento(s);
      // a rischio quando resta al massimo un giorno di margine
      return a && a.mancanti >= 2 && a.mancanti <= a.giorni && a.giorni - a.mancanti <= 1 ? a : null;
    },
    testi: [
      'Ti servono {mancanti} sessioni in {giorni} giorni: oggi è il giorno giusto.',
      'Corpo libero a {fatte}/{obiettivo}: una sessione oggi rimette la settimana in rotta.',
      '{giorni} giorni, {mancanti} sessioni. Inizia oggi con trazioni e flessioni.',
      'Settimana ancora tutta recuperabile: allenati oggi, ne mancano {mancanti}.',
    ],
  },
  {
    id: 'sonno',
    area: 'sonno',
    priorita: 80,
    valuta: (s) => {
      if (!disponibile(s, 'sonno')) return null;
      const tarde = [0, 1, 2].filter((i) => {
        const data = aggiungiGiorni(s.oggi, -i);
        const ora = s.c.giorni.get(data)?.aLetto;
        if (!ora || inPausa('sonno', data, s.c.vacanze)) return false;
        return !orarioRispettato(ora, limiteLetto(s.c.giorni.get(aggiungiGiorni(data, -1)), s.r));
      }).length;
      if (tarde < 2) return null;
      const calcio = s.r.eccezioneCalcio && calcioNelGiorno(s, s.oggi);
      return { limite: calcio ? s.r.oraLettoDopoCalcio : s.r.oraLetto };
    },
    testi: [
      'Stasera a letto entro le {limite}: metti una sveglia 30 minuti prima.',
      'Recupera il sonno: stasera luci spente entro le {limite}.',
      'Ultime notti lunghe. Obiettivo di stasera: a letto entro le {limite}.',
      'Prepara tutto presto e lascia il telefono fuori dal letto: entro le {limite}.',
    ],
  },
  {
    id: 'dieta',
    area: 'dieta',
    priorita: 70,
    valuta: (s) => {
      if (!disponibile(s, 'dieta')) return null;
      const no = intervallo(lunedi(s.oggi), s.oggi).filter(
        (d) => s.c.giorni.get(d)?.dieta === 'no' && !inPausa('dieta', d, s.c.vacanze),
      ).length;
      return no >= 2 ? { n: no } : null;
    },
    testi: [
      'Rimetti al centro il piano: prepara ora il prossimo pasto.',
      'Un pasto alla volta: oggi decidi in anticipo pranzo e cena.',
      'Fai la spesa o prepara le porzioni: il piano diventa la scelta facile.',
      'Ripartire conta più di tutto: il prossimo pasto segui il piano.',
    ],
  },
  {
    id: 'schermo',
    area: 'schermo',
    priorita: 60,
    valuta: (s) => {
      if (!disponibile(s, 'schermo')) return null;
      const minuti = intervallo(aggiungiGiorni(s.oggi, -6), s.oggi)
        .filter((d) => !inPausa('schermo', d, s.c.vacanze))
        .map((d) => s.c.giorni.get(d)?.minutiSchermo);
      const m = media(minuti);
      return minuti.filter((x) => x !== undefined).length >= 3 && m! > s.r.maxSchermo
        ? { media: Math.round(m!), max: s.r.maxSchermo }
        : null;
    },
    testi: [
      'Schermo a {media} min di media: metti un limite alle due app che usi di più.',
      'Media {media} min (limite {max}): stasera telefono in un’altra stanza.',
      'Togli le notifiche non urgenti: è il modo più rapido per scendere da {media} min.',
      'Attiva il bianco e nero dopo cena: aiuta a restare sotto i {max} min.',
    ],
  },
  {
    id: 'calcio',
    area: 'calcio',
    priorita: 55,
    valuta: (s) =>
      disponibile(s, 'calcio') && giornoSettimana(s.oggi) >= 4 &&
      sessioniSettimana('calcio', s.oggi, s.c) < s.r.calcioMin
        ? {}
        : null,
    testi: [
      'Ancora nessuna partita questa settimana: scrivi oggi per organizzarne una.',
      'Il weekend è l’occasione giusta per il calcio: senti la squadra.',
      'Manca la partita della settimana: cerca un campo per sabato o domenica.',
    ],
  },
  {
    id: 'priorita',
    area: 'produttivita',
    priorita: 50,
    valuta: (s) =>
      disponibile(s, 'produttivita') && s.ora >= 4 && s.ora < 12 &&
      !s.c.giorni.get(s.oggi)?.priorita?.some((p) => p.trim())
        ? {}
        : null,
    testi: [
      'Scrivi le 3 priorità di oggi: due minuti che indirizzano la giornata.',
      'Qual è la cosa più importante di oggi? Scrivila qui sotto, poi altre due.',
      'Prima delle notifiche, le tue 3 priorità.',
    ],
  },
  {
    id: 'allenamento-recupero',
    area: 'corpo',
    priorita: 45,
    valuta: (s) => {
      const a = allenamento(s);
      return a && a.mancanti > a.giorni && a.giorni > 0 ? a : null;
    },
    testi: [
      'Una sessione oggi vale comunque: porta il conteggio a {fatte} + 1.',
      'Chiudi bene la settimana: anche 20 minuti di corpo libero contano.',
      'Prepara la prossima settimana con una sessione leggera oggi.',
    ],
  },
  {
    id: 'positivo-streak',
    area: null,
    priorita: 12,
    valuta: (s) => {
      const nomi = { sonno: 'a letto in orario', dieta: 'di dieta rispettata', cervicale: 'di esercizi cervicale', schermo: 'sotto il limite schermo' };
      const [migliore] = AREE_STREAK_GIORNO.filter((a) => disponibile(s, a))
        .map((a) => ({ cosa: nomi[a], n: streakGiornaliera(a, s.oggi, s.c).giorni }))
        .sort((a, b) => b.n - a.n);
      return migliore && migliore.n >= 3 ? migliore : null;
    },
    testi: [
      '{n} giorni {cosa}: stai costruendo un’abitudine. Ripeti oggi.',
      'Bella serie: {n} giorni {cosa}. Aggiungine uno.',
      '{n} giorni {cosa}. È così che si cambia: continua.',
    ],
  },
  {
    id: 'positivo-corpo',
    area: 'corpo',
    priorita: 11,
    valuta: (s) => {
      const fatte = sessioniSettimana('corpo', s.oggi, s.c);
      return disponibile(s, 'corpo') && fatte >= s.r.corpoSettimana ? { fatte } : null;
    },
    testi: [
      '{fatte} sessioni a corpo libero questa settimana: obiettivo centrato. Cura il recupero.',
      'Allenamento della settimana completato ({fatte}). Oggi puoi goderti il risultato.',
      'Obiettivo corpo libero raggiunto: punta su sonno e dieta per farlo rendere.',
    ],
  },
  {
    id: 'avvio',
    area: null,
    priorita: 20,
    valuta: (s) => {
      const registrati = intervallo(aggiungiGiorni(s.oggi, -6), s.oggi).filter((d) => s.c.giorni.get(d)?.checkin);
      return registrati.length < 3 ? {} : null;
    },
    testi: [
      'Fai il check-in stasera: con qualche giorno di dati il coach diventa preciso.',
      'Si parte da un tocco: registra la giornata stasera.',
      'Bastano pochi check-in per vedere dove sei. Il prossimo è stasera.',
    ],
  },
  {
    id: 'base',
    area: null,
    priorita: 0,
    valuta: (s) => ({
      fatti: intervallo(aggiungiGiorni(s.oggi, -6), s.oggi).filter((d) => puntiArea('cervicale', d, s.c) === 100).length,
    }),
    testi: [
      'Niente di urgente: scegli un obiettivo di oggi e fallo per primo.',
      'Giornata aperta: 10 minuti di postura sono un buon primo passo.',
      'Tutto sotto controllo. Cervicale fatta {fatti} volte in 7 giorni: aggiungi oggi.',
    ],
  },
];
