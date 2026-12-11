import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.nwarfn.yunitereplay',
  appName: 'Yunite Replay',
  webDir: 'dist',
  bundledWebRuntime: false,
  plugins: { CapacitorHttp: { enabled: true } }
};
export default config;
