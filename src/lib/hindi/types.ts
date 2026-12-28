export type HindiEncoding = 'unicode' | 'krutidev' | 'devlys';

export type HindiLayoutId =
  | 'inscript'
  | 'inscript2'
  | 'remington_gail'
  | 'remington_cbi'
  | 'phonetic'
  | 'krutidev_010'
  | 'devlys_010';

export type FingerId =
  | 'leftPinky'
  | 'leftRing'
  | 'leftMiddle'
  | 'leftIndex'
  | 'rightIndex'
  | 'rightMiddle'
  | 'rightRing'
  | 'rightPinky'
  | 'thumb';

export type VirtualKeyboardMode = 'both' | 'hindi' | 'minimal' | 'hidden';

export interface KeyMapping {
  /** KeyboardEvent.code, e.g. 'KeyA', 'Digit1', 'Semicolon' */
  code: string;
  /** Physical US QWERTY label */
  label: string;
  /** Output character (Unicode Devanagari) when pressed normally */
  normal: string;
  /** Output character when pressed with Shift */
  shift?: string;
  /** Output character when pressed with AltGr (Right Alt / Ctrl+Alt) */
  altGr?: string;
  /** Output character when pressed with Shift + AltGr */
  shiftAltGr?: string;
  /** Assigned finger for touch typing */
  finger: FingerId;
  /** Optional relative Tailwind width class */
  width?: string;
  /** True for non-printable/modifier keys */
  isSpecial?: boolean;
  /** Optional visual display override for normal layer (e.g. dotted circle for matras) */
  displayNormal?: string;
  /** Optional visual display override for shift layer */
  displayShift?: string;
}

export interface HindiFontOption {
  id: string;
  name: string;
  cssFamily: string;
  encoding: HindiEncoding;
  isSystem?: boolean;
  description: string;
  descriptionHi: string;
}

export interface HindiLayoutDefinition {
  id: HindiLayoutId;
  name: string;
  nameHi: string;
  shortName: string;
  encoding: HindiEncoding;
  category: 'unicode' | 'legacy';
  description: string;
  descriptionHi: string;
  compatibleFonts: string[];
  defaultFont: string;
  examSupport: string[];
  verified: boolean;
  useComposition?: boolean;
  /** Mapping keyed by KeyboardEvent.code */
  mapping: Record<string, KeyMapping>;
}

export interface HindiConfig {
  layout: HindiLayoutId;
  fontId: string;
  encoding: HindiEncoding;
  showVirtualKeyboard: boolean;
  showFingerGuidance: boolean;
  virtualKeyboardMode: VirtualKeyboardMode;
  rememberPreferences: boolean;
  configured: boolean;
}

export interface NextKeyHint {
  code: string;
  label: string;
  char: string;
  displayChar: string;
  shift: boolean;
  altGr: boolean;
  finger: FingerId;
}

export interface HindiEvaluationResult {
  totalGraphemes: number;
  typedGraphemes: number;
  correctEntries: number;
  incorrectEntries: number;
  missingEntries: number;
  extraEntries: number;
  matraErrors: number;
  shiftErrors: number;
  accuracy: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  kpm: number;
  errors: number;
}

export const DEFAULT_HINDI_CONFIG: HindiConfig = {
  layout: 'remington_gail',
  fontId: 'mangal',
  encoding: 'unicode',
  showVirtualKeyboard: true,
  showFingerGuidance: true,
  virtualKeyboardMode: 'both',
  rememberPreferences: true,
  configured: false,
};

export const FINGER_LABELS: Record<FingerId, { en: string; hi: string }> = {
  leftPinky: { en: 'Left Pinky', hi: 'बायीं छोटी उंगली' },
  leftRing: { en: 'Left Ring', hi: 'बायीं अनामिका' },
  leftMiddle: { en: 'Left Middle', hi: 'बायीं मध्य उंगली' },
  leftIndex: { en: 'Left Index', hi: 'बायीं तर्जनी' },
  rightIndex: { en: 'Right Index', hi: 'दायीं तर्जनी' },
  rightMiddle: { en: 'Right Middle', hi: 'दायीं मध्य उंगली' },
  rightRing: { en: 'Right Ring', hi: 'दायीं अनामिका' },
  rightPinky: { en: 'Right Pinky', hi: 'दायीं छोटी उंगली' },
  thumb: { en: 'Thumbs', hi: 'अंगूठा' },
};
