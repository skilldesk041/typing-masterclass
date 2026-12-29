import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { usePWA } from '@/contexts/PWAContext';

const OFFLINE_HIDE_SECONDS = 30;

export const PWAUpdateBanner: React.FC = () => {
  const { updateAvailable, applyUpdate, dismissUpdate, isOnline, pendingSyncCount } = usePWA();

  const [offlineVisible, setOfflineVisible] = useState(!isOnline);
  const [offlineCountdown, setOfflineCountdown] = useState(OFFLINE_HIDE_SECONDS);
  const [onlineVisible, setOnlineVisible] = useState(false);
  const prevOnlineRef = useRef(isOnline);

  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = isOnline;

    if (!isOnline) {
      setOnlineVisible(false);
      setOfflineCountdown(OFFLINE_HIDE_SECONDS);
      setOfflineVisible(true);
    } else if (!wasOnline && isOnline) {
      setOfflineVisible(false);
      setOnlineVisible(true);
    }
  }, [isOnline]);

  useEffect(() => {
    if (!offlineVisible || isOnline) return;
    if (offlineCountdown <= 0) {
      setOfflineVisible(false);
      return;
    }
    const timer = setInterval(() => {
      setOfflineCountdown((prev) => {
        if (prev <= 1) {
          setOfflineVisible(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [offlineVisible, offlineCountdown, isOnline]);

  if (!isOnline && offlineVisible) {
    return (
      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-xl border border-amber-500/40 bg-card shadow-lg p-3 flex items-start gap-3">
        <WifiOff className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs flex-1">
          <p className="font-semibold text-foreground">
            You are offline
            <span className="ml-2 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              ({offlineCountdown}s)
            </span>
          </p>
          <p className="text-muted-foreground mt-0.5">
            Cached lessons &amp; typing practice still work locally.
            {pendingSyncCount > 0 ? ` (${pendingSyncCount} pending sync)` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOfflineVisible(false)}
          aria-label="Dismiss offline notification"
          className="text-muted-foreground hover:text-foreground shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (isOnline && onlineVisible) {
    return (
      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-xl border border-emerald-500/40 bg-card shadow-lg p-3 flex items-start gap-3">
        <Wifi className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
        <div className="text-xs flex-1">
          <p className="font-semibold text-foreground">You are back online</p>
          <p className="text-muted-foreground mt-0.5">
            Connection restored. Your progress is ready to sync.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOnlineVisible(false)}
          aria-label="Dismiss online notification"
          className="text-muted-foreground hover:text-foreground shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-xl border border-primary/40 bg-card shadow-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-primary shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">Update Available</p>
            <p className="text-xs text-muted-foreground">
              A new version of Typing Master is available.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissUpdate}
          aria-label="Dismiss update notification"
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="outline" onClick={dismissUpdate}>
          Later
        </Button>
        <Button size="sm" onClick={applyUpdate} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Update Now
        </Button>
      </div>
    </div>
  );
};

export default PWAUpdateBanner;
