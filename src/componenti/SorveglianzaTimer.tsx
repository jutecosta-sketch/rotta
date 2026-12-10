import { useEffect } from 'react';
import { concludiTimer } from '../db/db';
import { fineDi } from '../dominio/timer';
import type { TimerAttivo } from '../dominio/tipi';
import { suona, vibra } from '../dispositivo';

/** Chiude il timer quando scade, anche se è successo mentre l'app era chiusa. */
export function SorveglianzaTimer({ timer }: { timer: TimerAttivo | null }) {
  useEffect(() => {
    if (!timer || timer.fermoA !== undefined) return;
    const controlla = async () => {
      if (Date.now() < fineDi(timer)) return;
      const chiuso = await concludiTimer(Date.now());
      // si avvisa solo se la fine è appena avvenuta con l'app aperta
      if (chiuso && document.visibilityState === 'visible' && Date.now() - fineDi(chiuso) < 5000) {
        suona();
        vibra([300, 150, 300]);
      }
    };
    const attesa = setTimeout(controlla, Math.max(fineDi(timer) - Date.now(), 0));
    document.addEventListener('visibilitychange', controlla);
    return () => {
      clearTimeout(attesa);
      document.removeEventListener('visibilitychange', controlla);
    };
  }, [timer?.inizio, timer?.durata, timer?.fermoA]);
  return null;
}
