import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { toast } from '@/hooks/use-toast';

export const IMMERSIVE_PREFERENCE_KEY = 'immersiveModePreference';

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function checkFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const root = document.documentElement as FullscreenElement;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
  if (enabled === false) return false;
  return (
    typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function'
  );
}

interface ImmersiveModeContextType {
  isFullscreen: boolean;
  isFullscreenSupported: boolean;
  immersivePreference: boolean;
  setImmersivePreference: (enabled: boolean) => void;
  enterFullscreen: () => Promise<boolean>;
  exitFullscreen: () => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
}

const ImmersiveModeContext = createContext<ImmersiveModeContextType | undefined>(undefined);

export const ImmersiveModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));
  const [isFullscreenSupported] = useState<boolean>(() => checkFullscreenSupported());
  const [immersivePreference, setImmersivePreferenceState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(IMMERSIVE_PREFERENCE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const syncFullscreenState = useCallback(() => {
    const active = Boolean(getFullscreenElement());
    setIsFullscreen(active);
    if (typeof document !== 'undefined') {
      if (active) {
        document.documentElement.dataset.immersive = 'true';
      } else {
        delete document.documentElement.dataset.immersive;
      }
    }
  }, []);

  useEffect(() => {
    syncFullscreenState();
    document.addEventListener('fullscreenchange', syncFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncFullscreenState);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreenState);
      document.removeEventListener('webkitfullscreenchange', syncFullscreenState);
      delete document.documentElement.dataset.immersive;
    };
  }, [syncFullscreenState]);

  const setImmersivePreference = useCallback((enabled: boolean) => {
    setImmersivePreferenceState(enabled);
    try {
      localStorage.setItem(IMMERSIVE_PREFERENCE_KEY, String(enabled));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const enterFullscreen = useCallback(async (): Promise<boolean> => {
    if (!checkFullscreenSupported()) {
      toast({
        title: 'Fullscreen not supported',
        description: 'Your browser or device does not support the Fullscreen API.',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const root = document.documentElement as FullscreenElement;
      if (typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        await root.webkitRequestFullscreen();
      }
      setImmersivePreference(true);
      syncFullscreenState();
      return true;
    } catch {
      toast({
        title: 'Could not enter fullscreen',
        description: 'Fullscreen mode must be triggered by a direct click or tap.',
        variant: 'destructive',
      });
      return false;
    }
  }, [setImmersivePreference, syncFullscreenState]);

  const exitFullscreen = useCallback(async (): Promise<boolean> => {
    if (!getFullscreenElement()) {
      syncFullscreenState();
      return true;
    }
    try {
      const doc = document as FullscreenDocument;
      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
      setImmersivePreference(false);
      syncFullscreenState();
      return true;
    } catch {
      return false;
    }
  }, [setImmersivePreference, syncFullscreenState]);

  const toggleFullscreen = useCallback(async (): Promise<boolean> => {
    if (getFullscreenElement()) {
      return exitFullscreen();
    }
    return enterFullscreen();
  }, [enterFullscreen, exitFullscreen]);

  return (
    <ImmersiveModeContext.Provider
      value={{
        isFullscreen,
        isFullscreenSupported,
        immersivePreference,
        setImmersivePreference,
        enterFullscreen,
        exitFullscreen,
        toggleFullscreen,
        settingsOpen,
        setSettingsOpen,
      }}
    >
      {children}
    </ImmersiveModeContext.Provider>
  );
};

export const useImmersiveMode = () => {
  const ctx = useContext(ImmersiveModeContext);
  if (!ctx) {
    throw new Error('useImmersiveMode must be used within an ImmersiveModeProvider');
  }
  return ctx;
};
