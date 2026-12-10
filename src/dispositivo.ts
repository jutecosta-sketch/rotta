// Funzioni del telefono: vibrazione, suono e schermo sempre acceso.
import { KeepAwake } from '@capacitor-community/keep-awake';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';

export const vibra = (schema: number | number[] = 200) => {
  navigator.vibrate?.(schema);
};

let audio: AudioContext | undefined;
/** Va chiamata durante un tocco: i browser non permettono suoni senza. */
export const preparaSuono = () => {
  audio ??= new AudioContext();
  void audio.resume();
};

export function suona() {
  if (!audio) return;
  for (const [ritardo, frequenza] of [[0, 660], [0.25, 880], [0.5, 990]]) {
    const nota = audio.createOscillator();
    const volume = audio.createGain();
    const t = audio.currentTime + ritardo;
    nota.frequency.value = frequenza;
    volume.gain.setValueAtTime(0.25, t);
    volume.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    nota.connect(volume).connect(audio.destination);
    nota.start(t);
    nota.stop(t + 0.23);
  }
}

/** Tiene acceso lo schermo finché `attivo` è vero. */
export function useSchermoAcceso(attivo: boolean) {
  useEffect(() => {
    if (!attivo) return;
    if (Capacitor.isNativePlatform()) {
      void KeepAwake.keepAwake();
      return () => void KeepAwake.allowSleep();
    }
    let blocco: WakeLockSentinel | undefined;
    let chiuso = false;
    const richiedi = async () => {
      try {
        blocco = await navigator.wakeLock?.request('screen');
        if (chiuso) await blocco?.release();
      } catch {
        // batteria scarica o funzione non disponibile: si va avanti senza
      }
    };
    // il browser rilascia il blocco quando l'app va in background
    const ritorno = () => document.visibilityState === 'visible' && void richiedi();
    void richiedi();
    document.addEventListener('visibilitychange', ritorno);
    return () => {
      chiuso = true;
      document.removeEventListener('visibilitychange', ritorno);
      void blocco?.release();
    };
  }, [attivo]);
}
