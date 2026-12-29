export interface WindowControlsOverlayRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WindowControlsOverlayGeometryChangeEvent extends Event {
  readonly titlebarAreaRect: DOMRect;
  readonly visible: boolean;
}

export interface WindowControlsOverlayAPI extends EventTarget {
  readonly visible: boolean;
  getTitlebarAreaRect(): DOMRect;
}

export interface WCOState {
  supported: boolean;
  visible: boolean;
  isDisplayModeActive: boolean;
  titlebarRect: WindowControlsOverlayRect | null;
  insetTop: number;
  insetLeft: number;
  insetRight: number;
  titlebarHeight: number;
}

export function getNavigatorWCO(): WindowControlsOverlayAPI | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & { windowControlsOverlay?: WindowControlsOverlayAPI };
  return nav.windowControlsOverlay ?? null;
}

export function isWindowControlsOverlayDisplayMode(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(display-mode: window-controls-overlay)').matches;
  } catch {
    return false;
  }
}

export function computeWCOInsets(
  rect: WindowControlsOverlayRect | null,
  viewportWidth: number,
  visible: boolean
): Pick<WCOState, 'insetTop' | 'insetLeft' | 'insetRight' | 'titlebarHeight'> {
  if (!visible || !rect || rect.width <= 0 || viewportWidth <= 0) {
    return {
      insetTop: 0,
      insetLeft: 0,
      insetRight: 0,
      titlebarHeight: 0,
    };
  }

  const insetTop = Math.max(0, Math.round(rect.y));
  const insetLeft = Math.max(0, Math.round(rect.x));
  const insetRight = Math.max(0, Math.round(viewportWidth - (rect.x + rect.width)));
  const titlebarHeight = Math.max(0, Math.round(rect.height));

  return { insetTop, insetLeft, insetRight, titlebarHeight };
}

export function readWindowControlsOverlayState(): WCOState {
  const overlay = getNavigatorWCO();
  const isDisplayModeActive = isWindowControlsOverlayDisplayMode();

  if (!overlay) {
    return {
      supported: false,
      visible: false,
      isDisplayModeActive,
      titlebarRect: null,
      insetTop: 0,
      insetLeft: 0,
      insetRight: 0,
      titlebarHeight: 0,
    };
  }

  let visible = Boolean(overlay.visible);
  let titlebarRect: WindowControlsOverlayRect | null = null;

  try {
    const domRect = overlay.getTitlebarAreaRect();
    if (domRect) {
      titlebarRect = {
        x: domRect.x,
        y: domRect.y,
        width: domRect.width,
        height: domRect.height,
      };
    }
  } catch {
    visible = false;
  }

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const insets = computeWCOInsets(titlebarRect, viewportWidth, visible);

  return {
    supported: true,
    visible,
    isDisplayModeActive,
    titlebarRect,
    ...insets,
  };
}

export function applyWCOCssVariables(state: WCOState): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (state.visible) {
    root.dataset.wco = 'active';
    root.style.setProperty('--wco-inset-top', `${state.insetTop}px`);
    root.style.setProperty('--wco-inset-left', `${state.insetLeft}px`);
    root.style.setProperty('--wco-inset-right', `${state.insetRight}px`);
    root.style.setProperty('--wco-titlebar-height', `${state.titlebarHeight}px`);
  } else {
    delete root.dataset.wco;
    root.style.setProperty('--wco-inset-top', '0px');
    root.style.setProperty('--wco-inset-left', '0px');
    root.style.setProperty('--wco-inset-right', '0px');
    root.style.setProperty('--wco-titlebar-height', '0px');
  }
}

export const THEME_COLORS = {
  light: '#ffffff',
  dark: '#141f38',
} as const;

export function syncMetaThemeColor(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const color = THEME_COLORS[theme];

  // Update any non-media-scoped theme-color meta tag
  const existing = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]:not([media])'
  );
  if (existing) {
    existing.setAttribute('content', color);
  } else {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    document.head.appendChild(meta);
  }

  // Also keep media-scoped tags aligned with active override so Chromium PWAs pick up immediately
  const mediaTags = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"][media]'
  );
  mediaTags.forEach((tag) => {
    tag.setAttribute('content', color);
  });
}
