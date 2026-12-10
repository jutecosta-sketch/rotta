import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Carta({ titolo, children, destra }: { titolo?: string; children: ReactNode; destra?: string }) {
  return (
    <section className="rounded-2xl bg-carta p-4">
      {titolo && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-semibold">{titolo}</h2>
          {destra && <span className="text-right text-sm text-tenue">{destra}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pulsante({ attivo, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { attivo?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={attivo}
      className={`min-h-11 rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:opacity-40 ${
        attivo ? 'bg-accento text-white' : 'bg-rilievo text-testo'
      } ${className}`}
      {...props}
    />
  );
}

export function Scelte<T extends string | number | boolean>({ valore, opzioni, onScelta, colonne }: {
  valore: T | undefined;
  opzioni: [T, string][];
  onScelta: (v: T) => void;
  colonne: number;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${colonne}, minmax(0, 1fr))` }}>
      {opzioni.map(([v, etichetta]) => (
        <Pulsante key={String(v)} attivo={valore === v} onClick={() => onScelta(v)}>
          {etichetta}
        </Pulsante>
      ))}
    </div>
  );
}

export function Barra({ valore, massimo }: { valore: number; massimo: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-rilievo">
      <div
        className={`h-full rounded-full ${valore >= massimo ? 'bg-bene' : 'bg-accento'}`}
        style={{ width: `${Math.min(valore / Math.max(massimo, 1), 1) * 100}%` }}
      />
    </div>
  );
}

/** "7,5" e "7.5" vanno bene entrambi; vuoto = non indicato. */
export function numero(testo: string): number | undefined {
  const n = Number(testo.trim().replace(',', '.'));
  return testo.trim() === '' || !Number.isFinite(n) || n < 0 ? undefined : n;
}
