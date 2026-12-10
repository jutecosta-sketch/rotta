import type { CapacitorConfig } from '@capacitor/cli';
import { NOME_APP } from './src/app.config.ts';

const config: CapacitorConfig = {
  appId: 'it.personale.rotta',
  appName: NOME_APP,
  webDir: 'dist',
  backgroundColor: '#0f1115',
};

export default config;
