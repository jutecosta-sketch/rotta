/** Tutti i valori di XP e livelli: modificali qui. */
export const XP = {
  checkin: 10,
  obiettivoGiornaliero: 5,
  obiettivoSettimanale: 30,
  streak: { 7: 25, 14: 50, 30: 100, 60: 200, 100: 400 } as Record<number, number>,
  revisione: 20,
  focus: 5,
  focusMassimoAlGiorno: 8,
  sfida: 50,
};

export const LIVELLI = {
  primo: 100, // XP per passare dal livello 1 al 2
  crescita: 1.15,
  // nome della fascia a partire da quel livello
  nomi: [
    [1, 'Mozzo'], [5, 'Marinaio'], [10, 'Timoniere'], [15, 'Nostromo'], [20, 'Capitano'], [30, 'Ammiraglio'],
  ] as [number, string][],
};
