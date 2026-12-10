// Icone a linea disegnate a mano: nessuna dipendenza, funzionano offline.
const FORME = {
  casa: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  grafico: 'M4 4v16h16M8 15l3-4 3 2 5-6',
  spunta: 'M5 12.5l4.5 4.5L19 7.5',
  coppa: 'M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8',
  cursori: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  sonno: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z',
  dieta: 'M12 7c-5-3-8 1-7 6s4 8 7 6c3 2 6-1 7-6s-2-9-7-6zM12 7c0-2 1-4 3-4',
  corpo: 'M4 9v6M7 7v10M7 12h10M17 7v10M20 9v6',
  calcio: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8l4 3-1.5 4.5h-5L8 11zM12 8V3M16 11l4.5-1.5M14.5 15.5l2.5 4M9.5 15.5L7 19.5M8 11L3.5 9.5',
  cervicale: 'M12 3.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM5 11c4 2 10 2 14 0M12 13v4M12 17l-3 4M12 17l3 4',
  schermo: 'M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zM11 18h2',
  produttivita: 'M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  energia: 'M13 3L5 14h6l-1 7 8-11h-6z',
  fiamma: 'M12 3c1 4 6 5.5 6 11a6 6 0 01-12 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 1.5-2 .5-6 1.5-9z',
  scintilla: 'M12 3l2 6.5 6.5 2.5-6.5 2.5L12 21l-2-6.5L3.5 12 10 9.5z',
  freccia: 'M9 5l7 7-7 7',
  indietro: 'M15 5l-7 7 7 7',
  lucchetto: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  play: 'M8 5l11 7-11 7z',
  orologio: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2',
} as const;

export type NomeIcona = keyof typeof FORME;

export function Icona({ nome, className = 'size-5' }: { nome: NomeIcona; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={FORME[nome]} />
    </svg>
  );
}

/** Quadratino colorato con l'icona di un'area. */
export function Distintivo({ nome }: { nome: NomeIcona }) {
  const colore = `var(--color-${nome}, var(--color-accento))`;
  return (
    <span className="grid size-9 flex-none place-items-center rounded-xl"
      style={{ color: colore, background: `color-mix(in srgb, ${colore} 16%, transparent)` }}>
      <Icona nome={nome} />
    </span>
  );
}
