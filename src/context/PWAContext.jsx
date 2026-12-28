import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectEnvironment } from '../lib/pwaDetect';

import { PWAContext } from '../hooks/usePWA';
const DISMISS_KEY = 'ztypers-pwa-banner-dismissed';

export function PWAProvider({ children }) {
  const [env] = useState(() => detectEnvironment());
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => env.isStandalone);
  const [installOutcome, setInstallOutcome] = useState(''); // accepted | dismissed | ''
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [swStatus, setSwStatus] = useState('unregistered');
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === 'true'; } catch { return false; }
  });

  const waitingWorkerRef = useRef(null);

  // Capture beforeinstallprompt & appinstalled early
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallOutcome('accepted');
    };
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onModeChange = (e) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    mq?.addEventListener?.('change', onModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      mq?.removeEventListener?.('change', onModeChange);
    };
  }, []);

  // Register Service Worker safely in production only
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return undefined;
    let cancelled = false;
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (cancelled) return;
        setSwStatus('registered');
        if (reg.waiting) {
          waitingWorkerRef.current = reg.waiting;
          setUpdateAvailable(true);
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorkerRef.current = nw;
              setUpdateAvailable(true);
            }
          });
        });
      })
      .catch(() => {
        if (!cancelled) setSwStatus('error');
      });

    // First activation claims the existing page. Only a replacement needs a reload.
    let controlled = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    const onCtrlChange = () => {
      if (!controlled) {
        controlled = Boolean(navigator.serviceWorker.controller);
        return;
      }
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onCtrlChange);
    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onCtrlChange);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { ok: false, outcome: 'unavailable' };
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setInstallOutcome(choice?.outcome || 'dismissed');
      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
      }
      return { ok: choice?.outcome === 'accepted', outcome: choice?.outcome || 'dismissed' };
    } catch {
      setDeferredPrompt(null);
      return { ok: false, outcome: 'error' };
    }
  }, [deferredPrompt]);

  const applyUpdate = useCallback(() => {
    if (waitingWorkerRef.current) {
      waitingWorkerRef.current.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }, []);

  const dismissUpdate = useCallback(() => setUpdateAvailable(false), []);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try { sessionStorage.setItem(DISMISS_KEY, 'true'); } catch { /* ignore */ }
  }, []);

  const value = useMemo(() => ({
    env,
    canInstallNatively: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    installOutcome,
    updateAvailable,
    swStatus,
    bannerDismissed,
    promptInstall,
    applyUpdate,
    dismissUpdate,
    dismissBanner,
  }), [
    env,
    deferredPrompt,
    isInstalled,
    installOutcome,
    updateAvailable,
    swStatus,
    bannerDismissed,
    promptInstall,
    applyUpdate,
    dismissUpdate,
    dismissBanner,
  ]);

  return <PWAContext.Provider value={value}>{children}</PWAContext.Provider>;
}
