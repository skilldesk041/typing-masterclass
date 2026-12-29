import { useEffect, useState } from 'react';
import {
  WCOState,
  applyWCOCssVariables,
  getNavigatorWCO,
  readWindowControlsOverlayState,
} from '@/lib/pwa/windowControls';

export function useWindowControlsOverlay(): WCOState {
  const [state, setState] = useState<WCOState>(() => readWindowControlsOverlayState());

  useEffect(() => {
    const update = () => {
      const next = readWindowControlsOverlayState();
      applyWCOCssVariables(next);
      setState(next);
    };

    update();

    const overlay = getNavigatorWCO();
    let resizeRaf: number | null = null;
    const onResize = () => {
      if (resizeRaf !== null) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        update();
      });
    };

    overlay?.addEventListener('geometrychange', update);
    window.addEventListener('resize', onResize);

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: window-controls-overlay)')
        : null;
    mq?.addEventListener?.('change', update);

    return () => {
      overlay?.removeEventListener('geometrychange', update);
      window.removeEventListener('resize', onResize);
      mq?.removeEventListener?.('change', update);
      if (resizeRaf !== null) {
        window.cancelAnimationFrame(resizeRaf);
      }
    };
  }, []);

  return state;
}
