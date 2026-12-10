import { useEffect, useState } from 'react';
import { Anello, Carta, Pulsante, Scelte, Titolo, numero } from '../componenti/ui';
import { aggiornaImpostazioni } from '../db/db';
import { oggiLogico } from '../dominio/date';
import { avvia, ferma, orologio, restante, riprendi } from '../dominio/timer';
import type { ConfigTimer, Dati, FaseTimer } from '../dominio/tipi';
import { preparaSuono } from '../dispositivo';

const FASI: [FaseTimer, string][] = [['lavoro', 'Lavoro'], ['pausa', 'Pausa'], ['pausaLunga', 'Pausa lunga']];
const CAMPI: [keyof ConfigTimer, string][] = [
  ['lavoro', 'Lavoro (min)'], ['pausa', 'Pausa (min)'], ['pausaLunga', 'Pausa lunga (min)'], ['ogni', 'Pausa lunga ogni'],
];

export function Focus({ dati }: { dati: Dati }) {
  const { timer: config, timerAttivo, faseTimer } = dati.impostazioni;
  const oggi = oggiLogico();
  const priorita = (dati.giorni.find((g) => g.data === oggi)?.priorita ?? []).filter((p) => p.trim());
  const [scelta, setScelta] = useState(timerAttivo?.priorita ?? '');
  const [adesso, setAdesso] = useState(Date.now);
  const sessioni = dati.focus.filter((s) => s.data === oggi);
  const inPausa = timerAttivo?.fermoA !== undefined;

  useEffect(() => {
    if (!timerAttivo || inPausa) return;
    setAdesso(Date.now());
    const t = setInterval(() => setAdesso(Date.now()), 250);
    return () => clearInterval(t);
  }, [timerAttivo, inPausa]);

  const fase = timerAttivo?.fase ?? faseTimer;
  const durata = timerAttivo?.durata ?? config[fase] * 60_000;
  const resto = timerAttivo ? restante(timerAttivo, adesso) : durata;

  return (
    <>
      <Titolo sotto={`Oggi: ${sessioni.length} sessioni, ${sessioni.reduce((a, s) => a + s.minuti, 0)} minuti`}>Focus</Titolo>

      {!timerAttivo && (
        <Scelte colonne={3} valore={fase} opzioni={FASI} onScelta={(f) => aggiornaImpostazioni({ faseTimer: f })} />
      )}

      <Carta>
        <div className="flex flex-col items-center gap-3 py-4">
          <Anello valore={(100 * resto) / durata} testo={orologio(resto)} />
          <p className="text-sm text-tenue">
            {FASI.find(([f]) => f === fase)![1]}
            {inPausa && ' · in pausa'}
            {timerAttivo?.priorita && ` · ${timerAttivo.priorita}`}
          </p>
        </div>
      </Carta>

      {!timerAttivo && fase === 'lavoro' && priorita.length > 0 && (
        <Carta titolo="Su cosa lavori?" icona="produttivita">
          <Scelte colonne={1} valore={scelta} onScelta={setScelta}
            opzioni={[...priorita.map((p): [string, string] => [p, p]), ['', 'Altro']]} />
        </Carta>
      )}

      {!timerAttivo ? (
        <Pulsante attivo className="py-4 text-lg" onClick={() => {
          preparaSuono();
          aggiornaImpostazioni({ timerAttivo: avvia(fase, config, Date.now(), scelta || undefined) });
        }}>
          Avvia
        </Pulsante>
      ) : (
        <>
          <Pulsante attivo className="py-4 text-lg" onClick={() => {
            preparaSuono();
            aggiornaImpostazioni({ timerAttivo: inPausa ? riprendi(timerAttivo, Date.now()) : ferma(timerAttivo, Date.now()) });
          }}>
            {inPausa ? 'Riprendi' : 'Pausa'}
          </Pulsante>
          <Pulsante onClick={() => confirm('Interrompere? La sessione non verrà contata.') && aggiornaImpostazioni({ timerAttivo: null })}>
            Interrompi
          </Pulsante>
        </>
      )}

      {!timerAttivo && (
        <Carta titolo="Durate" icona="orologio">
          <div className="flex flex-col gap-2">
            {CAMPI.map(([campo, etichetta]) => (
              <label key={campo} className="flex items-center justify-between gap-3 text-sm">
                {etichetta}
                <input key={config[campo]} inputMode="numeric" className="w-20 text-right" defaultValue={config[campo]}
                  onBlur={(e) => {
                    const v = Math.round(numero(e.target.value) ?? 0);
                    if (v >= 1 && v <= 180) aggiornaImpostazioni({ timer: { ...config, [campo]: v } });
                    else e.target.value = String(config[campo]);
                  }} />
              </label>
            ))}
          </div>
        </Carta>
      )}
    </>
  );
}
