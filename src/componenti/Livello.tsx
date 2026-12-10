import { aggiornaImpostazioni } from '../db/db';
import { livelloDa } from '../dominio/gioco/livelli';
import { totaleXp } from '../dominio/gioco/xp';
import type { Dati } from '../dominio/tipi';
import { Icona } from './Icona';
import { Barra, Pulsante } from './ui';

export function BarraLivello({ dati }: { dati: Dati }) {
  const l = livelloDa(totaleXp(dati.xp));
  return (
    <a href="#/bacheca" className="flex items-center gap-3 rounded-3xl border border-bordo bg-carta p-3">
      <span className="sfumatura grid size-11 flex-none place-items-center rounded-2xl text-lg font-bold text-white">{l.livello}</span>
      <span className="min-w-0 flex-1">
        <span className="mb-1.5 flex justify-between text-sm">
          <b>{l.nome}</b>
          <span className="text-xs text-tenue">{l.nelLivello}/{l.perSalire} XP</span>
        </span>
        <Barra valore={l.nelLivello} massimo={l.perSalire} />
      </span>
      <Icona nome="freccia" className="size-4 text-tenue" />
    </a>
  );
}

/** Compare una volta sola quando si sale di livello. */
export function Festa({ dati }: { dati: Dati }) {
  const l = livelloDa(totaleXp(dati.xp));
  if (l.livello <= dati.impostazioni.livelloVisto) return null;
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/70 p-8" role="dialog" aria-label="Nuovo livello">
      <div className="festa w-full max-w-xs rounded-3xl border border-bordo bg-carta p-6 text-center">
        <div className="sfumatura mx-auto mb-4 grid size-24 place-items-center rounded-full text-4xl font-bold text-white">{l.livello}</div>
        <p className="text-sm text-tenue">Nuovo livello</p>
        <p className="mb-5 text-2xl font-bold">{l.nome}</p>
        <Pulsante attivo className="w-full" onClick={() => aggiornaImpostazioni({ livelloVisto: l.livello })}>Avanti</Pulsante>
      </div>
    </div>
  );
}
