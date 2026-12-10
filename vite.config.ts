/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { NOME_APP } from './src/app.config.ts';

// Su GitHub Actions il nome del repository viene letto in automatico.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'rotta';
const baseWeb = repo.endsWith('.github.io') ? '/' : `/${repo}/`;

export default defineConfig(({ mode }) => {
  const apk = mode === 'apk';
  return {
    base: apk ? './' : baseWeb,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        disable: apk, // nell'APK i file sono già dentro l'app
        registerType: 'autoUpdate',
        includeAssets: ['icona.svg', 'apple-touch-icon.png'],
        manifest: {
          name: NOME_APP,
          short_name: NOME_APP,
          description: 'Il mio diario degli obiettivi',
          lang: 'it',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#0f1115',
          background_color: '#0f1115',
          icons: [
            { src: 'icona-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icona-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icona-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
    test: { environment: 'node' },
  };
});
