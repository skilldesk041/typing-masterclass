import { createContext, useContext } from 'react';
import { detectEnvironment } from '../lib/pwaDetect';

export const PWAContext = createContext(null);

export function usePWA() {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    return {
      env: detectEnvironment(),
      canInstallNatively: false,
      isInstalled: false,
      installOutcome: '',
      updateAvailable: false,
      swStatus: 'unregistered',
      bannerDismissed: true,
      promptInstall: async () => ({ ok: false, outcome: 'unavailable' }),
      applyUpdate: () => {},
      dismissUpdate: () => {},
      dismissBanner: () => {},
    };
  }
  return ctx;
}
