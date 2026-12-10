import type { Impostazioni, Regole } from './tipi';

export const REGOLE_PREDEFINITE: Regole = {
  validoDal: '0000-01-01',
  oraLetto: '23:00',
  oraLettoDopoCalcio: '00:30',
  eccezioneCalcio: true,
  oreSonno: 7.5,
  maxSchermo: 180,
  zeroSchermo: 360,
  corpoSettimana: 3,
  calcioMin: 1,
  calcioMax: 2,
  cervicaleGiorni: 5,
  jollySettimana: 1,
  pesi: { sonno: 1, dieta: 1, cervicale: 1, schermo: 1, produttivita: 1 },
  attive: {
    sonno: true, dieta: true, corpo: true, calcio: true,
    cervicale: true, schermo: true, produttivita: true, energia: true,
  },
};

export const IMPOSTAZIONI_PREDEFINITE: Impostazioni = {
  id: 'app',
  nomeApp: 'Rotta',
  tema: 'scuro',
  giorniCalcio: [],
  // esempi da adattare alle indicazioni del proprio fisioterapista
  routine: {
    cervicale: [
      { id: 'e1', nome: 'Retrazione del mento', ripetizioni: 10, lati: false },
      { id: 'e2', nome: 'Inclinazione laterale del collo', secondi: 30, lati: true },
      { id: 'e3', nome: 'Rotazione delle spalle indietro', ripetizioni: 10, lati: false },
      { id: 'e4', nome: 'Apertura del petto allo stipite', secondi: 30, lati: false },
    ],
    corpo: [
      { id: 'c1', nome: 'Flessioni', ripetizioni: 12, lati: false },
      { id: 'c2', nome: 'Trazioni', ripetizioni: 6, lati: false },
      { id: 'c3', nome: 'Plank', secondi: 40, lati: false },
    ],
  },
  eserciziRecord: ['Trazioni', 'Flessioni'],
  timer: { lavoro: 25, pausa: 5, pausaLunga: 15, ogni: 4 },
  timerAttivo: null,
  faseTimer: 'lavoro',
  livelloVisto: 1,
  nomi: {
    sonno: 'Sonno',
    dieta: 'Dieta',
    corpo: 'Corpo libero',
    calcio: 'Calcio',
    cervicale: 'Cervicale e postura',
    schermo: 'Detox digitale',
    produttivita: 'Produttività',
    energia: 'Energia',
  },
};
