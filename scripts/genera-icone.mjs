// Disegna l'icona (una bussola) e la salva in PNG, senza dipendenze.
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const SFONDO = [15, 17, 21], BLU = [57, 135, 229], BIANCO = [242, 244, 248];

const dentro = (x, y, p) => {
  const lati = p.map(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  });
  return lati.every((v) => v >= 0) || lati.every((v) => v <= 0);
};

/** Colore del punto in coordinate 0-100, o null se trasparente. */
function colore(x, y, { forma, scala }) {
  const u = 50 + (x - 50) / scala, v = 50 + (y - 50) / scala;
  if (dentro(u, v, [[68, 32], [57, 57], [43, 43]])) return BIANCO;
  if (dentro(u, v, [[32, 68], [43, 43], [57, 57]])) return BLU;
  if (Math.abs(Math.hypot(u - 50, v - 50) - 32) <= 3) return BLU;
  if (forma === 'nessuna') return null;
  if (forma === 'cerchio') return Math.hypot(x - 50, y - 50) <= 50 ? SFONDO : null;
  return SFONDO;
}

function png(lato, opzioni) {
  const righe = Buffer.alloc((lato * 4 + 1) * lato);
  for (let j = 0; j < lato; j++) {
    for (let i = 0; i < lato; i++) {
      const somma = [0, 0, 0];
      let pieni = 0;
      for (let s = 0; s < 16; s++) {
        const c = colore(((i + ((s % 4) + 0.5) / 4) * 100) / lato, ((j + (Math.floor(s / 4) + 0.5) / 4) * 100) / lato, opzioni);
        if (c) {
          pieni++;
          c.forEach((v, k) => (somma[k] += v));
        }
      }
      const o = j * (lato * 4 + 1) + 1 + i * 4;
      if (pieni) somma.forEach((v, k) => (righe[o + k] = Math.round(v / pieni)));
      righe[o + 3] = Math.round((pieni * 255) / 16);
    }
  }
  const blocco = (tipo, dati) => {
    const corpo = Buffer.concat([Buffer.from(tipo), dati]);
    const lung = Buffer.alloc(4), crc = Buffer.alloc(4);
    lung.writeUInt32BE(dati.length);
    crc.writeUInt32BE(crc32(corpo));
    return Buffer.concat([lung, corpo, crc]);
  };
  const testata = Buffer.alloc(13);
  testata.writeUInt32BE(lato, 0);
  testata.writeUInt32BE(lato, 4);
  testata.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', testata),
    blocco('IDAT', deflateSync(righe)), blocco('IEND', Buffer.alloc(0))]);
}

const pieno = { forma: 'quadrato', scala: 1 };
writeFileSync('public/icona-192.png', png(192, pieno));
writeFileSync('public/icona-512.png', png(512, pieno));
writeFileSync('public/icona-maskable.png', png(512, { forma: 'quadrato', scala: 0.8 }));
writeFileSync('public/apple-touch-icon.png', png(180, pieno));

// Icone e schermata di avvio dell'APK, se il progetto Android esiste.
const res = 'android/app/src/main/res';
if (existsSync(res)) {
  for (const [dpi, f] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const dir = `${res}/mipmap-${dpi}`;
    writeFileSync(`${dir}/ic_launcher.png`, png(48 * f, pieno));
    writeFileSync(`${dir}/ic_launcher_round.png`, png(48 * f, { forma: 'cerchio', scala: 0.9 }));
    writeFileSync(`${dir}/ic_launcher_foreground.png`, png(108 * f, { forma: 'nessuna', scala: 0.62 }));
  }
  writeFileSync(`${res}/values/ic_launcher_background.xml`,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F1115</color>\n</resources>\n');
  // sostituisce il logo di Capacitor nella schermata di avvio
  for (const dir of readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const splash = `${res}/${dir}/splash.png`;
    if (existsSync(splash)) rmSync(splash);
  }
  writeFileSync(`${res}/drawable/splash.xml`,
    '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android">\n    <solid android:color="#0F1115" />\n</shape>\n');
}
console.log('Icone create.');
