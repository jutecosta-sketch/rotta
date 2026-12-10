import { db } from '../db/db';
import { lunedi, oggiLogico } from '../dominio/date';
import { XP } from '../dominio/gioco/config';
import { progresso, proposteSfide, sfidaAttiva, siPuoScegliere } from '../dominio/gioco/sfide';
import { contestoDa } from '../dominio/gioco/xp';
import type { Dati } from '../dominio/tipi';
import { Barra, Carta, Pulsante } from './ui';

export function CartaSfida({ dati }: { dati: Dati }) {
  const oggi = oggiLogico();
  const settimana = lunedi(oggi);
  const c = contestoDa(dati);
  const sfida = sfidaAttiva(oggi, dati.sfide);
  const scegli = (id: string | null) => db.sfide.put({ settimana, sfida: id });

  if (siPuoScegliere(oggi, dati.sfide)) {
    return (
      <Carta titolo="Sfida della settimana" icona="coppa" destra={`+${XP.sfida} XP`}>
        <p className="mb-3 text-sm text-tenue">Il coach ne propone tre: scegline una, entro martedì.</p>
        <div className="flex flex-col gap-2">
          {proposteSfide(oggi, c, dati.misure).map((s) => (
            <Pulsante key={s.id} className="text-left" onClick={() => scegli(s.id)}>{s.titolo}</Pulsante>
          ))}
          <button type="button" className="py-2 text-sm text-tenue" onClick={() => scegli(null)}>Nessuna questa settimana</button>
        </div>
      </Carta>
    );
  }
  if (!sfida) return null;
  const p = progresso(sfida, settimana, c);
  return (
    <Carta titolo="Sfida in corso" icona="coppa" destra={p.completata ? 'Completata ✓' : `${p.fatti}/${p.su}`}>
      <p className="mb-2 text-sm">{sfida.titolo}</p>
      <Barra valore={p.fatti} massimo={p.su} />
    </Carta>
  );
}
