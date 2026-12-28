import React, { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';
import {
  PlatformInfo,
  detectPlatform,
  getPendingOfflineRecords,
  isRunningStandalone,
  markOfflineRecordsSynced,
} from '@/lib/pwa';
import { saveTestRecord } from '@/lib/progressTracker';

export type PWAInstallStatus =
  | 'ready'
  | 'menu'
  | 'manual'
  | 'prompting'
  | 'installed'
  | 'dismissed'
  | 'standalone'
  | 'unsupported'
  | 'unknown';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface PWAContextType {
  platformInfo: PlatformInfo;
  installStatus: PWAInstallStatus;
  canPromptInstall: boolean;
  isStandalone: boolean;
  isOnline: boolean;
  updateAvailable: boolean;
  pendingSyncCount: number;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  applyUpdate: () => void;
  dismissUpdate: () => void;
  syncOfflineRecords: () => Promise<number>;
}

const PWAContext = createContext<PWAContextType | undefined>(undefined);

export const PWAProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [platformInfo, setPlatformInfo] = useState<PlatformInfo>(() => detectPlatform());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => isRunningStandalone());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installStatus, setInstallStatus] = useState<PWAInstallStatus>(() => {
    const info = detectPlatform();
    if (info.isStandalone) return 'standalone';
    if (info.isIOS) return 'manual';
    if (info.isInAppBrowser) return 'unsupported';
    if (info.browser === 'firefox') return 'unsupported';
    if (info.supportsBeforeInstallPromptLikely) return 'menu';
    return 'unknown';
  });
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const promptingRef = useRef(false);

  // Sync offline IndexedDB records safely into local progressTracker
  const syncOfflineRecords = useCallback(async (): Promise<number> => {
    const pending = await getPendingOfflineRecords();
    setPendingSyncCount(pending.length);
    if (pending.length === 0 || !navigator.onLine) return 0;

    const syncedIds: string[] = [];
    for (const rec of pending) {
      saveTestRecord({
        type: rec.type,
        wpm: rec.wpm,
        accuracy: rec.accuracy,
        errors: rec.errors,
        timeSpent: rec.timeSpent,
        title: rec.title,
        language: rec.language,
        layout: rec.layout,
      });
      syncedIds.push(rec.id);
    }
    await markOfflineRecordsSynced(syncedIds);
    setPendingSyncCount(0);
    return syncedIds.length;
  }, []);

  // Capture beforeinstallprompt & appinstalled early
  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvt);
      setInstallStatus((prev) => (prev === 'standalone' ? 'standalone' : 'ready'));
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstallStatus('installed');
    };

    const mq = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => {
      const standalone = isRunningStandalone();
      setIsStandalone(standalone);
      setPlatformInfo(detectPlatform());
      if (standalone) setInstallStatus('standalone');
    };

    const onOnline = () => {
      setIsOnline(true);
      syncOfflineRecords();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    mq.addEventListener?.('change', onDisplayModeChange);

    // Initial check for pending offline records
    getPendingOfflineRecords().then((r) => setPendingSyncCount(r.length));

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      mq.removeEventListener?.('change', onDisplayModeChange);
    };
  }, [syncOfflineRecords]);

  // Register Service Worker safely & detect updates
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!window.isSecureContext && window.location.hostname !== 'localhost') return;

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(registration.waiting);
          setUpdateAvailable(true);
        }

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(newWorker);
              setUpdateAvailable(true);
            }
          });
        });
      })
      .catch(() => {
        // Silent in dev if SW unavailable
      });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt || promptingRef.current) return 'unavailable';
    promptingRef.current = true;
    setInstallStatus('prompting');

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setInstallStatus('installed');
        return 'accepted';
      } else {
        setInstallStatus('dismissed');
        return 'dismissed';
      }
    } catch {
      setDeferredPrompt(null);
      setInstallStatus('menu');
      return 'unavailable';
    } finally {
      promptingRef.current = false;
    }
  }, [deferredPrompt]);

  const applyUpdate = useCallback(() => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    setUpdateAvailable(false);
  }, [waitingWorker]);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  return (
    <PWAContext.Provider
      value={{
        platformInfo,
        installStatus,
        canPromptInstall: Boolean(deferredPrompt),
        isStandalone,
        isOnline,
        updateAvailable,
        pendingSyncCount,
        triggerInstall,
        applyUpdate,
        dismissUpdate,
        syncOfflineRecords,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
};

export const usePWA = () => {
  const ctx = useContext(PWAContext);
  if (!ctx) throw new Error('usePWA must be used within a PWAProvider');
  return ctx;
};
