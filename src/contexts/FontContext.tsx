import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import {
  DEFAULT_HINDI_CONFIG,
  HINDI_FONTS,
  HINDI_LAYOUT_LIST,
  HindiConfig,
  HindiEncoding,
  HindiLayoutId,
  VirtualKeyboardMode,
  getCompatibleFonts,
  getFontById,
  getLayoutDefinition,
} from '@/lib/hindi';

export type HindiKeyboardLayout = HindiLayoutId;

export const hindiKeyboardLayouts = HINDI_LAYOUT_LIST.map((l) => ({
  name: l.name,
  nameHi: l.nameHi,
  value: l.id as HindiKeyboardLayout,
  category: l.category,
  encoding: l.encoding,
}));

export const fonts = [
  { name: 'Inter', value: 'Inter, sans-serif' },
  { name: 'Roboto', value: 'Roboto, sans-serif' },
  { name: 'Poppins', value: 'Poppins, sans-serif' },
  { name: 'Montserrat', value: 'Montserrat, sans-serif' },
  { name: 'Open Sans', value: 'Open Sans, sans-serif' },
  { name: 'Lato', value: 'Lato, sans-serif' },
  { name: 'Ubuntu', value: 'Ubuntu, sans-serif' },
  { name: 'Noto Sans', value: 'Noto Sans, sans-serif' },
];

export const hindiKeyboardFonts = HINDI_FONTS.map((f) => ({
  id: f.id,
  name: f.name,
  value: f.cssFamily,
  encoding: f.encoding,
}));

const HINDI_CONFIG_STORAGE_KEY = 'tm_hindi_config';

function loadStoredHindiConfig(): HindiConfig {
  try {
    const raw = localStorage.getItem(HINDI_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HindiConfig>;
      const layoutDef = getLayoutDefinition(parsed.layout || DEFAULT_HINDI_CONFIG.layout);
      const compatible = getCompatibleFonts(layoutDef.encoding);
      const fontId = compatible.some((f) => f.id === parsed.fontId)
        ? parsed.fontId!
        : layoutDef.defaultFont;
      return {
        ...DEFAULT_HINDI_CONFIG,
        ...parsed,
        layout: layoutDef.id,
        encoding: layoutDef.encoding,
        fontId,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return DEFAULT_HINDI_CONFIG;
}

interface FontContextType {
  currentFont: string;
  setFont: (font: string) => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  hindiKeyboardFont: string;
  setHindiKeyboardFont: (font: string) => void;
  hindiKeyboardLayout: HindiKeyboardLayout;
  setHindiKeyboardLayout: (layout: HindiKeyboardLayout) => void;
  // Centralized Hindi configuration
  hindiConfig: HindiConfig;
  hindiEncoding: HindiEncoding;
  hindiFontId: string;
  setHindiFontById: (fontId: string) => void;
  updateHindiConfig: (patch: Partial<HindiConfig>) => void;
  resetHindiConfig: () => void;
  setVirtualKeyboardMode: (mode: VirtualKeyboardMode) => void;
  setShowVirtualKeyboard: (show: boolean) => void;
  setShowFingerGuidance: (show: boolean) => void;
  activeSessionRunning: boolean;
  setActiveSessionRunning: (running: boolean) => void;
}

const FontContext = createContext<FontContextType | undefined>(undefined);

export const FontProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentFont, setCurrentFont] = useState(
    () => localStorage.getItem('selectedFont') || 'Inter, sans-serif'
  );
  const [fontSize, setFontSizeState] = useState(
    () => parseInt(localStorage.getItem('fontSize') || '16', 10) || 16
  );
  const [hindiConfig, setHindiConfig] = useState<HindiConfig>(() => loadStoredHindiConfig());
  const [activeSessionRunning, setActiveSessionRunning] = useState(false);

  const persistConfig = useCallback((next: HindiConfig) => {
    if (next.rememberPreferences) {
      localStorage.setItem(HINDI_CONFIG_STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem('hindiKeyboardLayout', next.layout);
      localStorage.setItem('hindiKeyboardFont', getFontById(next.fontId).cssFamily);
    } else {
      localStorage.removeItem(HINDI_CONFIG_STORAGE_KEY);
    }
    const fontCss = getFontById(next.fontId).cssFamily;
    document.documentElement.style.setProperty('--hindi-keyboard-font', fontCss);
    window.dispatchEvent(new CustomEvent('hindiConfigChanged', { detail: next }));
  }, []);

  const updateHindiConfig = useCallback(
    (patch: Partial<HindiConfig>) => {
      setHindiConfig((prev) => {
        let layoutId = patch.layout ?? prev.layout;
        const layoutDef = getLayoutDefinition(layoutId);
        const encoding = layoutDef.encoding;
        const compatible = getCompatibleFonts(encoding);

        let fontId = patch.fontId ?? prev.fontId;
        if (!compatible.some((f) => f.id === fontId)) {
          fontId = layoutDef.defaultFont;
        }

        const next: HindiConfig = {
          ...prev,
          ...patch,
          layout: layoutDef.id,
          encoding,
          fontId,
        };
        persistConfig(next);
        return next;
      });
    },
    [persistConfig]
  );

  const setHindiKeyboardLayout = useCallback(
    (layout: HindiKeyboardLayout) => {
      const layoutDef = getLayoutDefinition(layout);
      updateHindiConfig({
        layout: layoutDef.id,
        encoding: layoutDef.encoding,
        fontId: layoutDef.defaultFont,
      });
    },
    [updateHindiConfig]
  );

  const setHindiFontById = useCallback(
    (fontId: string) => {
      updateHindiConfig({ fontId });
    },
    [updateHindiConfig]
  );

  const setHindiKeyboardFont = useCallback(
    (fontCss: string) => {
      const found = HINDI_FONTS.find((f) => f.cssFamily === fontCss || f.id === fontCss);
      if (found) {
        updateHindiConfig({ fontId: found.id });
      } else {
        document.documentElement.style.setProperty('--hindi-keyboard-font', fontCss);
      }
    },
    [updateHindiConfig]
  );

  const resetHindiConfig = useCallback(() => {
    localStorage.removeItem(HINDI_CONFIG_STORAGE_KEY);
    localStorage.removeItem('hindiKeyboardLayout');
    localStorage.removeItem('hindiKeyboardFont');
    setHindiConfig(DEFAULT_HINDI_CONFIG);
    const fontCss = getFontById(DEFAULT_HINDI_CONFIG.fontId).cssFamily;
    document.documentElement.style.setProperty('--hindi-keyboard-font', fontCss);
    window.dispatchEvent(new CustomEvent('hindiConfigChanged', { detail: DEFAULT_HINDI_CONFIG }));
  }, []);

  const setVirtualKeyboardMode = useCallback(
    (mode: VirtualKeyboardMode) => {
      updateHindiConfig({
        virtualKeyboardMode: mode,
        showVirtualKeyboard: mode !== 'hidden',
      });
    },
    [updateHindiConfig]
  );

  const setShowVirtualKeyboard = useCallback(
    (show: boolean) => {
      updateHindiConfig({
        showVirtualKeyboard: show,
        virtualKeyboardMode: show
          ? hindiConfig.virtualKeyboardMode === 'hidden'
            ? 'both'
            : hindiConfig.virtualKeyboardMode
          : 'hidden',
      });
    },
    [updateHindiConfig, hindiConfig.virtualKeyboardMode]
  );

  const setShowFingerGuidance = useCallback(
    (show: boolean) => {
      updateHindiConfig({ showFingerGuidance: show });
    },
    [updateHindiConfig]
  );

  const setFont = (font: string) => {
    setCurrentFont(font);
    localStorage.setItem('selectedFont', font);
    document.documentElement.style.setProperty('--selected-font', font);
  };

  const setFontSize = (size: number) => {
    setFontSizeState(size);
    localStorage.setItem('fontSize', size.toString());
    document.documentElement.style.fontSize = `${size}px`;
  };

  useEffect(() => {
    document.documentElement.style.setProperty('--selected-font', currentFont);
    document.documentElement.style.fontSize = `${fontSize}px`;
    document.documentElement.style.setProperty(
      '--hindi-keyboard-font',
      getFontById(hindiConfig.fontId).cssFamily
    );
  }, []);

  const hindiKeyboardFont = getFontById(hindiConfig.fontId).cssFamily;

  return (
    <FontContext.Provider
      value={{
        currentFont,
        setFont,
        fontSize,
        setFontSize,
        hindiKeyboardFont,
        setHindiKeyboardFont,
        hindiKeyboardLayout: hindiConfig.layout,
        setHindiKeyboardLayout,
        hindiConfig,
        hindiEncoding: hindiConfig.encoding,
        hindiFontId: hindiConfig.fontId,
        setHindiFontById,
        updateHindiConfig,
        resetHindiConfig,
        setVirtualKeyboardMode,
        setShowVirtualKeyboard,
        setShowFingerGuidance,
        activeSessionRunning,
        setActiveSessionRunning,
      }}
    >
      {children}
    </FontContext.Provider>
  );
};

export const useFont = () => {
  const context = useContext(FontContext);
  if (!context) {
    throw new Error('useFont must be used within a FontProvider');
  }
  return context;
};
