// Le date sono stringhe AAAA-MM-GG in ora locale; i calcoli usano UTC per evitare l'ora legale.
const due = (n: number) => String(n).padStart(2, '0');

/** "Oggi" finisce alle 4 del mattino: un check-in all'1 di notte vale per il giorno prima. */
export function oggiLogico(adesso: Date = new Date()): string {
  const d = new Date(adesso.getTime() - 4 * 3600_000);
  return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}

const inUtc = (data: string) => new Date(`${data}T00:00:00Z`);

export function aggiungiGiorni(data: string, n: number): string {
  const d = inUtc(data);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = lunedì ... 6 = domenica */
export const giornoSettimana = (data: string) => (inUtc(data).getUTCDay() + 6) % 7;

export const lunedi = (data: string) => aggiungiGiorni(data, -giornoSettimana(data));

export function intervallo(dal: string, al: string): string[] {
  const out: string[] = [];
  for (let d = dal; d <= al; d = aggiungiGiorni(d, 1)) out.push(d);
  return out;
}

export const formatta = (data: string, opzioni: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('it-IT', { ...opzioni, timeZone: 'UTC' }).format(inUtc(data));
