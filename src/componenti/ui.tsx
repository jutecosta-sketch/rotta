import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Distintivo, type NomeIcona } from './Icona';

export function Carta({ titolo, children, destra, icona }: {
  titolo?: string; children: ReactNode; destra?: string; icona?: NomeIcona;
}) {
  return (
    <section className="rounded-3xl border border-bordo bg-carta p-4">
      {titolo && (
        <div className="mb-3 flex items-center gap-3">
          {icona && <Distintivo nome={icona} />}
          <h2 className="font-semibold">{titolo}</h2>
          {destra && <span className="ml-auto text-right text-xs text-tenue">{destra}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Titolo({ children, sotto }: { children: ReactNode; sotto?: string }) {
  return (
    <header className="px-1">
      <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
      {sotto && <p className="text-sm text-tenue first-letter:uppercase">{sotto}</p>}
    </header>
  );
}

export function Pulsante({ attivo, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { attivo?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={attivo}
      className={`min-h-11 rounded-2xl px-3 py-2 text-sm font-medium transition active:scale-95 disabled:opacity-40 ${
        attivo ? 'sfumatura text-white' : 'bg-rilievo text-testo'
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

export function Barra({ valore, massimo, colore = 'var(--color-accento)' }: { valore: number; massimo: number; colore?: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-rilievo">
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${Math.min(valore / Math.max(massimo, 1), 1) * 100}%`,
          background: valore >= massimo ? 'var(--color-bene)' : colore,
        }}
      />
    </div>
  );
}

/** Anello del punteggio 0-100. */
export function Anello({ valore, testo }: { valore: number | null; testo?: string }) {
  const giro = 2 * Math.PI * 52;
  return (
    <div className="relative size-40 flex-none">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="anello" x1="0" x2="1">
            <stop offset="0" stopColor="var(--color-accento)" />
            <stop offset="1" stopColor="var(--color-accento2)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-rilievo)" strokeWidth="10" />
        {!!valore && (
          <circle cx="60" cy="60" r="52" fill="none" stroke="url(#anello)" strokeWidth="10" strokeLinecap="round"
            strokeDasharray={giro} strokeDashoffset={giro * (1 - valore / 100)} className="transition-all duration-700" />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-5xl font-bold tracking-tight">{testo ?? valore ?? '–'}</span>
      </div>
    </div>
  );
}

/** "7,5" e "7.5" vanno bene entrambi; vuoto = non indicato. */
export function numero(testo: string): number | undefined {
  const n = Number(testo.trim().replace(',', '.'));
  return testo.trim() === '' || !Number.isFinite(n) || n < 0 ? undefined : n;
}
