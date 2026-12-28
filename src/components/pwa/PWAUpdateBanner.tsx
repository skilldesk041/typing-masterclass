import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { usePWA } from '@/contexts/PWAContext';

export const PWAUpdateBanner: React.FC = () => {
  const { updateAvailable, applyUpdate, dismissUpdate, isOnline, pendingSyncCount } = usePWA();

  if (!isOnline) {
    return (
      <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-xl border border-amber-500/40 bg-card shadow-lg p-3 flex items-center gap-3">
        <WifiOff className="h-5 w-5 text-amber-500 shrink-0" />
        <div className="text-xs flex-1">
          <p className="font-semibold text-foreground">You are offline</p>
          <p className="text-muted-foreground">
            Cached lessons &amp; typing practice still work locally.
            {pendingSyncCount > 0 ? ` (${pendingSyncCount} pending sync)` : ''}
          </p>
        </div>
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
