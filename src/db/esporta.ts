import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { creaBackup } from '../dominio/backup';
import { oggiLogico } from '../dominio/date';
import { leggiTutto } from './db';

export async function esportaBackup() {
  const testo = creaBackup(await leggiTutto());
  const nome = `rotta-backup-${oggiLogico()}.json`;
  if (Capacitor.isNativePlatform()) {
    // La WebView dell'APK non sa scaricare file: si passa dal menu "Condividi".
    const { uri } = await Filesystem.writeFile({
      path: nome, data: testo, directory: Directory.Cache, encoding: Encoding.UTF8,
    });
    await Share.share({ title: nome, files: [uri] });
    return;
  }
  const url = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
