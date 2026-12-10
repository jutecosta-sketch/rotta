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
