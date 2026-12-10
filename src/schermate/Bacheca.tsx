import { Distintivo, Icona } from '../componenti/Icona';
import { BarraLivello } from '../componenti/Livello';
import { Titolo } from '../componenti/ui';
import { formatta } from '../dominio/date';
import { BADGE } from '../dominio/gioco/badge';
import { progresso, sfidaDa } from '../dominio/gioco/sfide';
import { contestoDa, totaleXp } from '../dominio/gioco/xp';
import type { Dati } from '../dominio/tipi';

export function Bacheca({ dati }: { dati: Dati }) {
  const presi = new Map(dati.badge.map((b) => [b.id, b.data]));
  // prima gli sbloccati, dal più recente
  const elenco = [...BADGE].sort((a, b) => (presi.get(b.id) ?? '').localeCompare(presi.get(a.id) ?? ''));
  const c = contestoDa(dati);
  const storico = [...dati.sfide].filter((s) => sfidaDa(s.sfida)).sort((a, b) => b.settimana.localeCompare(a.settimana));

  return (
    <>
      <Titolo sotto={`${totaleXp(dati.xp).toLocaleString('it-IT')} XP in totale`}>Bacheca</Titolo>
      <BarraLivello dati={dati} />
      <h2 className="px-1 font-semibold">Badge {presi.size}/{BADGE.length}</h2>
      <ul className="grid grid-cols-2 gap-3">
        {elenco.map((b) => {
          const data = presi.get(b.id);
          return (
            <li key={b.id} className={`rounded-3xl border p-3 ${data ? 'border-accento bg-carta' : 'border-bordo bg-carta/50'}`}>
              <div className={`mb-2 flex items-center justify-between ${data ? '' : 'opacity-40 grayscale'}`}>
                <Distintivo nome={b.icona} />
                {!data && <Icona nome="lucchetto" className="size-4" />}
              </div>
              <p className="text-sm font-semibold">{b.nome}</p>
              <p className="text-xs text-tenue">{b.descrizione}</p>
              {data && <p className="mt-1 text-xs text-bene">{formatta(data, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
            </li>
          );
        })}
      </ul>
      {storico.length > 0 && (
        <>
          <h2 className="px-1 font-semibold">Storico sfide</h2>
          <ul className="flex flex-col gap-2">
            {storico.map((s) => {
              const sfida = sfidaDa(s.sfida)!;
              const p = progresso(sfida, s.settimana, c);
              return (
                <li key={s.settimana} className="rounded-3xl border border-bordo bg-carta p-3 text-sm">
                  <p>{sfida.titolo}</p>
                  <p className="text-xs text-tenue">
                    Settimana del {formatta(s.settimana, { day: 'numeric', month: 'short' })} ·{' '}
                    <span className={p.completata ? 'text-bene' : ''}>{p.completata ? 'completata' : `${p.fatti}/${p.su}`}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
