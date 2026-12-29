import { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, Moon, PanelLeft, Settings, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useTheme } from '@/contexts/ThemeContext';
import { useImmersiveMode } from '@/contexts/ImmersiveModeContext';
import { SettingsDialog } from '@/components/SettingsDialog';
import { cn } from '@/lib/utils';

const HIDE_DELAY_MS = 500;

function useIsCoarsePointer(): boolean {
  const [isCoarse, setIsCoarse] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: none) and (pointer: coarse)');
    const onChange = (e: MediaQueryListEvent) => setIsCoarse(e.matches);
    setIsCoarse(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return isCoarse;
}

export function ImmersiveFloatingControls() {
  const { isFullscreen, exitFullscreen, settingsOpen, setSettingsOpen } = useImmersiveMode();
  const { toggleSidebar } = useSidebar();
  const { actualTheme, setTheme } = useTheme();
  const isTouchDevice = useIsCoarsePointer();

  const [panelVisible, setPanelVisible] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const hideTimerRef = useRef<number | null>(null);
  const pointerInsideRef = useRef(false);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const showPanel = useCallback(() => {
    clearHideTimer();
    setPanelVisible(true);
  }, [clearHideTimer]);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      if (!pointerInsideRef.current && !isFocusedWithin && !settingsOpen) {
        setPanelVisible(false);
      }
    }, HIDE_DELAY_MS);
  }, [clearHideTimer, isFocusedWithin, settingsOpen]);

  const handleZoneEnter = useCallback(() => {
    pointerInsideRef.current = true;
    showPanel();
  }, [showPanel]);

  const handleZoneLeave = useCallback(() => {
    pointerInsideRef.current = false;
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    if (!isFullscreen) {
      clearHideTimer();
      pointerInsideRef.current = false;
      setPanelVisible(false);
      setIsFocusedWithin(false);
    }
  }, [isFullscreen, clearHideTimer]);

  useEffect(() => {
    if (settingsOpen) {
      showPanel();
    } else if (!pointerInsideRef.current && !isFocusedWithin && isFullscreen) {
      scheduleHide();
    }
  }, [settingsOpen, isFullscreen, isFocusedWithin, showPanel, scheduleHide]);

  useEffect(() => {
    return () => clearHideTimer();
  }, [clearHideTimer]);

  if (!isFullscreen) {
    return null;
  }

  const shouldShowPanel = panelVisible || isFocusedWithin || settingsOpen;
  const toggleTheme = () => setTheme(actualTheme === 'dark' ? 'light' : 'dark');

  return (
    <>
      {/* Small invisible hover detection zone in the top-right corner */}
      <div
        data-testid="immersive-hover-zone"
        aria-hidden="true"
        onMouseEnter={handleZoneEnter}
        onMouseLeave={handleZoneLeave}
        className="fixed top-0 right-0 z-[100] h-14 w-24"
      />

      {/* Visible compact exit control for touchscreen devices */}
      {isTouchDevice && !shouldShowPanel && (
        <div className="fixed top-3 right-3 z-[101]">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={exitFullscreen}
            aria-label="Exit fullscreen"
            className="h-9 rounded-full border border-border/80 bg-card/90 px-3 shadow-lg backdrop-blur-md hover:bg-card"
          >
            <Minimize2 className="mr-1.5 h-3.5 w-3.5" />
            <span className="text-xs font-medium">Exit</span>
          </Button>
        </div>
      )}

      {/* Floating Control Panel */}
      <div
        role="toolbar"
        aria-label="Immersive mode controls"
        onMouseEnter={handleZoneEnter}
        onMouseLeave={handleZoneLeave}
        onFocusCapture={() => {
          setIsFocusedWithin(true);
          showPanel();
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusedWithin(false);
            if (!pointerInsideRef.current && !settingsOpen) {
              scheduleHide();
            }
          }
        }}
        className={cn(
          'fixed top-3 right-3 z-[101] flex items-center gap-1 rounded-full border border-border/80 bg-card/95 p-1.5 shadow-xl backdrop-blur-md transition-all duration-200 ease-out',
          shouldShowPanel ? 'immersive-panel-enter' : 'immersive-panel-exit'
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
          className="h-8 w-8 rounded-full hover:bg-muted"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title={actualTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="h-8 w-8 rounded-full hover:bg-muted"
        >
          {actualTheme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setSettingsOpen(true)}
          aria-label="Application settings"
          title="Application settings"
          className="h-8 w-8 rounded-full hover:bg-muted"
        >
          <Settings className="h-4 w-4" />
        </Button>

        <div className="mx-0.5 h-5 w-px bg-border/80" aria-hidden="true" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={exitFullscreen}
          aria-label="Exit fullscreen"
          title="Exit fullscreen (Esc)"
          className="h-8 rounded-full px-2.5 text-xs font-medium hover:bg-muted"
        >
          <Minimize2 className="mr-1.5 h-3.5 w-3.5" />
          <span>Exit</span>
        </Button>
      </div>

      {/* Controlled SettingsDialog so Settings works even while the main Navbar is hidden */}
      <SettingsDialog
        hideTrigger
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
    </>
  );
}
