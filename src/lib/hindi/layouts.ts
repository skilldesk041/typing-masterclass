import { HindiLayoutDefinition, HindiLayoutId, KeyMapping, FingerId } from './types';
import { formatMatraForDisplay } from './unicode';

/** Helper to construct a KeyMapping concisely */
function k(
  code: string,
  label: string,
  finger: FingerId,
  normal: string,
  shift?: string,
  altGr?: string,
  width?: string
): KeyMapping {
  return {
    code,
    label,
    finger,
    normal,
    shift,
    altGr,
    width,
    displayNormal: formatMatraForDisplay(normal),
    displayShift: shift ? formatMatraForDisplay(shift) : undefined,
  };
}

// ============================================================
// 1. Official BIS InScript (IS 13194:1991)
// ============================================================
const INSCRIPT_MAPPING: Record<string, KeyMapping> = {
  // Number row
  Backquote: k('Backquote', '`', 'leftPinky', '़', 'ॆ'),
  Digit1: k('Digit1', '1', 'leftPinky', '1', 'ऍ', '१'),
  Digit2: k('Digit2', '2', 'leftRing', '2', 'ॅ', '२'),
  Digit3: k('Digit3', '3', 'leftMiddle', '3', '्र', '३'),
  Digit4: k('Digit4', '4', 'leftIndex', '4', 'र्', '४'),
  Digit5: k('Digit5', '5', 'leftIndex', '5', 'ज्ञ', '५'),
  Digit6: k('Digit6', '6', 'rightIndex', '6', 'त्र', '६'),
  Digit7: k('Digit7', '7', 'rightIndex', '7', 'क्ष', '७'),
  Digit8: k('Digit8', '8', 'rightMiddle', '8', 'श्र', '८'),
  Digit9: k('Digit9', '9', 'rightRing', '9', '(', '९'),
  Digit0: k('Digit0', '0', 'rightPinky', '0', ')', '०'),
  Minus: k('Minus', '-', 'rightPinky', '-', 'ः'),
  Equal: k('Equal', '=', 'rightPinky', 'ृ', 'ऋ'),

  // Top row (QWERTY)
  KeyQ: k('KeyQ', 'Q', 'leftPinky', 'ौ', 'औ'),
  KeyW: k('KeyW', 'W', 'leftRing', 'ै', 'ऐ'),
  KeyE: k('KeyE', 'E', 'leftMiddle', 'ा', 'आ'),
  KeyR: k('KeyR', 'R', 'leftIndex', 'ी', 'ई'),
  KeyT: k('KeyT', 'T', 'leftIndex', 'ू', 'ऊ'),
  KeyY: k('KeyY', 'Y', 'rightIndex', 'ब', 'भ'),
  KeyU: k('KeyU', 'U', 'rightIndex', 'ह', 'ङ'),
  KeyI: k('KeyI', 'I', 'rightMiddle', 'ग', 'घ'),
  KeyO: k('KeyO', 'O', 'rightRing', 'द', 'ध'),
  KeyP: k('KeyP', 'P', 'rightPinky', 'ज', 'झ'),
  BracketLeft: k('BracketLeft', '[', 'rightPinky', 'ड', 'ढ'),
  BracketRight: k('BracketRight', ']', 'rightPinky', '़', 'ञ'),
  Backslash: k('Backslash', '\\', 'rightPinky', 'ॉ', 'ऑ'),

  // Home row (ASDF)
  KeyA: k('KeyA', 'A', 'leftPinky', 'ो', 'ओ'),
  KeyS: k('KeyS', 'S', 'leftRing', 'े', 'ए'),
  KeyD: k('KeyD', 'D', 'leftMiddle', '्', 'अ'),
  KeyF: k('KeyF', 'F', 'leftIndex', 'ि', 'इ'),
  KeyG: k('KeyG', 'G', 'leftIndex', 'ु', 'उ'),
  KeyH: k('KeyH', 'H', 'rightIndex', 'प', 'फ'),
  KeyJ: k('KeyJ', 'J', 'rightIndex', 'र', 'ऱ'),
  KeyK: k('KeyK', 'K', 'rightMiddle', 'क', 'ख'),
  KeyL: k('KeyL', 'L', 'rightRing', 'त', 'थ'),
  Semicolon: k('Semicolon', ';', 'rightPinky', 'च', 'छ'),
  Quote: k('Quote', "'", 'rightPinky', 'ट', 'ठ'),

  // Bottom row (ZXCV)
  KeyZ: k('KeyZ', 'Z', 'leftPinky', 'े', 'ऎ'),
  KeyX: k('KeyX', 'X', 'leftRing', 'ं', 'ँ'),
  KeyC: k('KeyC', 'C', 'leftMiddle', 'म', 'ण'),
  KeyV: k('KeyV', 'V', 'leftIndex', 'न', 'ऩ'),
  KeyB: k('KeyB', 'B', 'leftIndex', 'व', 'ऴ'),
  KeyN: k('KeyN', 'N', 'rightIndex', 'ल', 'ळ'),
  KeyM: k('KeyM', 'M', 'rightIndex', 'स', 'श'),
  Comma: k('Comma', ',', 'rightMiddle', ',', 'ष'),
  Period: k('Period', '.', 'rightRing', '.', '।'),
  Slash: k('Slash', '/', 'rightPinky', 'य', 'य़'),
};

// ============================================================
// 2. Enhanced InScript 2 (CDAC Extended AltGr Layer)
// ============================================================
const INSCRIPT2_MAPPING: Record<string, KeyMapping> = {
  ...INSCRIPT_MAPPING,
  Digit4: k('Digit4', '4', 'leftIndex', '4', 'र्', '₹'),
  KeyQ: k('KeyQ', 'Q', 'leftPinky', 'ौ', 'औ', 'ौ'),
  KeyW: k('KeyW', 'W', 'leftRing', 'ै', 'ऐ', 'ॐ'),
  KeyK: k('KeyK', 'K', 'rightMiddle', 'क', 'ख', 'क़'),
  KeyI: k('KeyI', 'I', 'rightMiddle', 'ग', 'घ', 'ग़'),
  KeyP: k('KeyP', 'P', 'rightPinky', 'ज', 'झ', 'ज़'),
  KeyH: k('KeyH', 'H', 'rightIndex', 'प', 'फ', 'फ़'),
  BracketLeft: k('BracketLeft', '[', 'rightPinky', 'ड', 'ढ', 'ड़'),
  KeyJ: k('KeyJ', 'J', 'rightIndex', 'र', 'ऱ', 'ऱ'),
  KeyD: k('KeyD', 'D', 'leftMiddle', '्', 'अ', 'द्य'),
  KeyL: k('KeyL', 'L', 'rightRing', 'त', 'थ', 'त्त'),
  KeyO: k('KeyO', 'O', 'rightRing', 'द', 'ध', 'द्ध'),
  KeyM: k('KeyM', 'M', 'rightIndex', 'स', 'श', 'श्र'),
  Period: k('Period', '.', 'rightRing', '.', '।', '॥'),
  Equal: k('Equal', '=', 'rightPinky', 'ृ', 'ऋ', 'ॄ'),
};

// ============================================================
// 3. Remington GAIL (Standard Govt Exam: CPCT, SSC, BSF, UPSSSC)
// ============================================================
const REMINGTON_GAIL_MAPPING: Record<string, KeyMapping> = {
  // Number row
  Backquote: k('Backquote', '`', 'leftPinky', '़', 'द्य'),
  Digit1: k('Digit1', '1', 'leftPinky', '१', '!'),
  Digit2: k('Digit2', '2', 'leftRing', '२', '/'),
  Digit3: k('Digit3', '3', 'leftMiddle', '३', 'रु'),
  Digit4: k('Digit4', '4', 'leftIndex', '४', '+'),
  Digit5: k('Digit5', '5', 'leftIndex', '५', 'ः'),
  Digit6: k('Digit6', '6', 'rightIndex', '६', '‘'),
  Digit7: k('Digit7', '7', 'rightIndex', '७', '-'),
  Digit8: k('Digit8', '8', 'rightMiddle', '८', '’'),
  Digit9: k('Digit9', '9', 'rightRing', '९', ';'),
  Digit0: k('Digit0', '0', 'rightPinky', '०', 'द्ध'),
  Minus: k('Minus', '-', 'rightPinky', '.', 'ऋ'),
  Equal: k('Equal', '=', 'rightPinky', 'त्र', 'ृ'),

  // Top row (QWERTY)
  KeyQ: k('KeyQ', 'Q', 'leftPinky', 'ु', 'फ'),
  KeyW: k('KeyW', 'W', 'leftRing', 'ू', 'ॅ'),
  KeyE: k('KeyE', 'E', 'leftMiddle', 'म', 'म्'),
  KeyR: k('KeyR', 'R', 'leftIndex', 'त', 'त्'),
  KeyT: k('KeyT', 'T', 'leftIndex', 'ज', 'ज्'),
  KeyY: k('KeyY', 'Y', 'rightIndex', 'ल', 'ल्'),
  KeyU: k('KeyU', 'U', 'rightIndex', 'न', 'न्'),
  KeyI: k('KeyI', 'I', 'rightMiddle', 'प', 'प्'),
  KeyO: k('KeyO', 'O', 'rightRing', 'व', 'व्'),
  KeyP: k('KeyP', 'P', 'rightPinky', 'च', 'च्'),
  BracketLeft: k('BracketLeft', '[', 'rightPinky', 'ख्', 'क्ष्'),
  BracketRight: k('BracketRight', ']', 'rightPinky', ',', 'द्व'),
  Backslash: k('Backslash', '\\', 'rightPinky', '?', 'द्य'),

  // Home row (ASDF)
  KeyA: k('KeyA', 'A', 'leftPinky', 'ं', '।'),
  KeyS: k('KeyS', 'S', 'leftRing', 'े', 'ै'),
  KeyD: k('KeyD', 'D', 'leftMiddle', 'क', 'क्'),
  KeyF: k('KeyF', 'F', 'leftIndex', 'ि', 'थ्'),
  KeyG: k('KeyG', 'G', 'leftIndex', 'ह', 'ळ'),
  KeyH: k('KeyH', 'H', 'rightIndex', 'ी', 'भ्'),
  KeyJ: k('KeyJ', 'J', 'rightIndex', 'र', 'श्र'),
  KeyK: k('KeyK', 'K', 'rightMiddle', 'ा', 'ज्ञ'),
  KeyL: k('KeyL', 'L', 'rightRing', 'स', 'स्'),
  Semicolon: k('Semicolon', ';', 'rightPinky', 'य', 'रू'),
  Quote: k('Quote', "'", 'rightPinky', 'श्', 'ष्'),

  // Bottom row (ZXCV)
  KeyZ: k('KeyZ', 'Z', 'leftPinky', '्र', 'र्'),
  KeyX: k('KeyX', 'X', 'leftRing', 'ग', 'ग्'),
  KeyC: k('KeyC', 'C', 'leftMiddle', 'ब', 'ब्'),
  KeyV: k('KeyV', 'V', 'leftIndex', 'अ', 'ट'),
  KeyB: k('KeyB', 'B', 'leftIndex', 'इ', 'ठ'),
  KeyN: k('KeyN', 'N', 'rightIndex', 'द', 'छ'),
  KeyM: k('KeyM', 'M', 'rightIndex', 'उ', 'ड'),
  Comma: k('Comma', ',', 'rightMiddle', 'ए', 'ढ'),
  Period: k('Period', '.', 'rightRing', 'ण', 'झ'),
  Slash: k('Slash', '/', 'rightPinky', 'ध्', 'घ्'),
};

// ============================================================
// 4. Remington CBI (Bihar / UP / Rajasthan variant)
// ============================================================
const REMINGTON_CBI_MAPPING: Record<string, KeyMapping> = {
  ...REMINGTON_GAIL_MAPPING,
  Digit3: k('Digit3', '3', 'leftMiddle', '३', 'रु'),
  Digit5: k('Digit5', '5', 'leftIndex', '५', ':'),
  Digit6: k('Digit6', '6', 'rightIndex', '६', '’'),
  Digit7: k('Digit7', '7', 'rightIndex', '७', '-'),
  Digit8: k('Digit8', '8', 'rightMiddle', '८', '‘'),
  Minus: k('Minus', '-', 'rightPinky', 'त्र', 'ऋ'),
  Equal: k('Equal', '=', 'rightPinky', 'ृ', '्'),
  BracketRight: k('BracketRight', ']', 'rightPinky', ',', 'झ'),
  KeyZ: k('KeyZ', 'Z', 'leftPinky', 'र्', '्र'),
  KeyA: k('KeyA', 'A', 'leftPinky', 'ं', '।'),
  Semicolon: k('Semicolon', ';', 'rightPinky', 'य', 'क्ष'),
  Quote: k('Quote', "'", 'rightPinky', 'श्', 'ष्'),
  Backslash: k('Backslash', '\\', 'rightPinky', 'ज्ञ', 'ः'),
  Period: k('Period', '.', 'rightRing', 'ण', '़'),
  Slash: k('Slash', '/', 'rightPinky', 'ध्', 'घ्'),
};

// ============================================================
// 5. Kruti Dev 010 (Legacy Remington)
// ============================================================
const KRUTIDEV_010_MAPPING: Record<string, KeyMapping> = {
  ...REMINGTON_GAIL_MAPPING,
  Backquote: k('Backquote', '`', 'leftPinky', '़', 'द्य'),
  Digit1: k('Digit1', '1', 'leftPinky', '१', '।'),
  Digit2: k('Digit2', '2', 'leftRing', '२', '/'),
  Digit3: k('Digit3', '3', 'leftMiddle', '३', 'ः'),
  Digit4: k('Digit4', '4', 'leftIndex', '४', '*'),
  Digit5: k('Digit5', '5', 'leftIndex', '५', '-'),
  Digit6: k('Digit6', '6', 'rightIndex', '६', '‘'),
  Digit7: k('Digit7', '7', 'rightIndex', '७', '’'),
  Digit8: k('Digit8', '8', 'rightMiddle', '८', 'द्ध'),
  Digit9: k('Digit9', '9', 'rightRing', '९', 'त्र'),
  Digit0: k('Digit0', '0', 'rightPinky', '०', 'ऋ'),
  Minus: k('Minus', '-', 'rightPinky', '.', 'ृ'),
  Equal: k('Equal', '=', 'rightPinky', '्', '्'),
  KeyA: k('KeyA', 'A', 'leftPinky', 'ं', '।'),
  KeyZ: k('KeyZ', 'Z', 'leftPinky', '्र', 'र्'),
};

// ============================================================
// 6. DevLys 010 (Legacy Remington variant)
// ============================================================
const DEVLYS_010_MAPPING: Record<string, KeyMapping> = {
  ...KRUTIDEV_010_MAPPING,
};

// ============================================================
// 7. Hindi Phonetic (QWERTY Transliteration Composition Engine)
// ============================================================
const PHONETIC_MAPPING: Record<string, KeyMapping> = {
  Backquote: k('Backquote', '`', 'leftPinky', '़', '~'),
  Digit1: k('Digit1', '1', 'leftPinky', '१', '!'),
  Digit2: k('Digit2', '2', 'leftRing', '२', '@'),
  Digit3: k('Digit3', '3', 'leftMiddle', '३', '#'),
  Digit4: k('Digit4', '4', 'leftIndex', '४', '₹'),
  Digit5: k('Digit5', '5', 'leftIndex', '५', '%'),
  Digit6: k('Digit6', '6', 'rightIndex', '६', 'ँ'),
  Digit7: k('Digit7', '7', 'rightIndex', '७', '&'),
  Digit8: k('Digit8', '8', 'rightMiddle', '८', '*'),
  Digit9: k('Digit9', '9', 'rightRing', '९', '('),
  Digit0: k('Digit0', '0', 'rightPinky', '०', ')'),
  Minus: k('Minus', '-', 'rightPinky', '-', '_'),
  Equal: k('Equal', '=', 'rightPinky', '=', '+'),

  KeyQ: k('KeyQ', 'Q', 'leftPinky', 'क़', 'औ'),
  KeyW: k('KeyW', 'W', 'leftRing', 'व', 'ऐ'),
  KeyE: k('KeyE', 'E', 'leftMiddle', 'ए', 'ऐ'),
  KeyR: k('KeyR', 'R', 'leftIndex', 'र', 'ऋ'),
  KeyT: k('KeyT', 'T', 'leftIndex', 'त', 'ट'),
  KeyY: k('KeyY', 'Y', 'rightIndex', 'य', 'ज्ञ'),
  KeyU: k('KeyU', 'U', 'rightIndex', 'उ', 'ऊ'),
  KeyI: k('KeyI', 'I', 'rightMiddle', 'इ', 'ई'),
  KeyO: k('KeyO', 'O', 'rightRing', 'ओ', 'औ'),
  KeyP: k('KeyP', 'P', 'rightPinky', 'प', 'फ'),
  BracketLeft: k('BracketLeft', '[', 'rightPinky', '[', '{'),
  BracketRight: k('BracketRight', ']', 'rightPinky', ']', '}'),
  Backslash: k('Backslash', '\\', 'rightPinky', '\\', '|'),

  KeyA: k('KeyA', 'A', 'leftPinky', 'अ', 'आ'),
  KeyS: k('KeyS', 'S', 'leftRing', 'स', 'श'),
  KeyD: k('KeyD', 'D', 'leftMiddle', 'द', 'ड'),
  KeyF: k('KeyF', 'F', 'leftIndex', 'फ़', 'फ़'),
  KeyG: k('KeyG', 'G', 'leftIndex', 'ग', 'ग़'),
  KeyH: k('KeyH', 'H', 'rightIndex', 'ह', 'ः'),
  KeyJ: k('KeyJ', 'J', 'rightIndex', 'ज', 'झ'),
  KeyK: k('KeyK', 'K', 'rightMiddle', 'क', 'ख़'),
  KeyL: k('KeyL', 'L', 'rightRing', 'ल', 'ळ'),
  Semicolon: k('Semicolon', ';', 'rightPinky', ';', ':'),
  Quote: k('Quote', "'", 'rightPinky', "'", '"'),

  KeyZ: k('KeyZ', 'Z', 'leftPinky', 'ज़', 'ज़'),
  KeyX: k('KeyX', 'X', 'leftRing', 'क्ष', 'क्ष'),
  KeyC: k('KeyC', 'C', 'leftMiddle', 'च', 'छ'),
  KeyV: k('KeyV', 'V', 'leftIndex', 'व', 'व'),
  KeyB: k('KeyB', 'B', 'leftIndex', 'ब', 'भ'),
  KeyN: k('KeyN', 'N', 'rightIndex', 'न', 'ण'),
  KeyM: k('KeyM', 'M', 'rightIndex', 'म', 'ं'),
  Comma: k('Comma', ',', 'rightMiddle', ',', '<'),
  Period: k('Period', '.', 'rightRing', '।', '॥'),
  Slash: k('Slash', '/', 'rightPinky', '/', '?'),
};

// ============================================================
// Centralized Layout Registry
// ============================================================
export const HINDI_LAYOUTS: Record<HindiLayoutId, HindiLayoutDefinition> = {
  remington_gail: {
    id: 'remington_gail',
    name: 'Remington GAIL',
    nameHi: 'रेमिंगटन गेल (GAIL)',
    shortName: 'Remington GAIL',
    encoding: 'unicode',
    category: 'unicode',
    description: 'Most popular Unicode Hindi typewriter layout for MP CPCT, UPSSSC, SSC, BSF & state exams.',
    descriptionHi: 'MP CPCT, UPSSSC, SSC, BSF और राज्य परीक्षाओं के लिए सबसे लोकप्रिय यूनिकोड हिंदी टाइपराइटर लेआउट।',
    compatibleFonts: ['mangal', 'nirmala_ui', 'noto_sans_devanagari', 'noto_serif_devanagari'],
    defaultFont: 'mangal',
    examSupport: ['CPCT', 'SSC', 'BSF', 'UPSSSC', 'High Court'],
    verified: true,
    mapping: REMINGTON_GAIL_MAPPING,
  },
  inscript: {
    id: 'inscript',
    name: 'Hindi InScript',
    nameHi: 'हिंदी इनस्क्रिप्ट (InScript)',
    shortName: 'InScript',
    encoding: 'unicode',
    category: 'unicode',
    description: 'Official Government of India BIS IS 13194:1991 standard Unicode Hindi keyboard layout.',
    descriptionHi: 'भारत सरकार का आधिकारिक मानक BIS IS 13194:1991 यूनिकोड हिंदी कीबोर्ड लेआउट।',
    compatibleFonts: ['mangal', 'nirmala_ui', 'noto_sans_devanagari', 'noto_serif_devanagari'],
    defaultFont: 'mangal',
    examSupport: ['CPCT', 'SSC', 'Central Govt', 'NIC', 'AIIMS'],
    verified: true,
    mapping: INSCRIPT_MAPPING,
  },
  inscript2: {
    id: 'inscript2',
    name: 'Hindi InScript 2',
    nameHi: 'हिंदी इनस्क्रिप्ट 2 (CDAC)',
    shortName: 'InScript 2',
    encoding: 'unicode',
    category: 'unicode',
    description: 'Enhanced InScript 2 layout with AltGr support for ₹, nukta letters (क़ ख़ ग़ ज़ फ़) and conjuncts.',
    descriptionHi: 'AltGr के साथ ₹, नुक़्ता अक्षर (क़ ख़ ग़ ज़ फ़) और संयुक्ताक्षर वाला उन्नत इनस्क्रिप्ट 2 लेआउट।',
    compatibleFonts: ['mangal', 'nirmala_ui', 'noto_sans_devanagari', 'noto_serif_devanagari'],
    defaultFont: 'noto_sans_devanagari',
    examSupport: ['Central Govt', 'CDAC', 'Digital India'],
    verified: true,
    mapping: INSCRIPT2_MAPPING,
  },
  remington_cbi: {
    id: 'remington_cbi',
    name: 'Remington CBI',
    nameHi: 'रेमिंगटन CBI',
    shortName: 'Remington CBI',
    encoding: 'unicode',
    category: 'unicode',
    description: 'Unicode Remington CBI variant widely used in Bihar, UP, Rajasthan and judicial typing exams.',
    descriptionHi: 'बिहार, UP, राजस्थान और न्यायिक टाइपिंग परीक्षाओं में प्रयुक्त यूनिकोड रेमिंगटन CBI लेआउट।',
    compatibleFonts: ['mangal', 'nirmala_ui', 'noto_sans_devanagari', 'noto_serif_devanagari'],
    defaultFont: 'mangal',
    examSupport: ['BSSC', 'Bihar Court', 'UP Police', 'RSSB'],
    verified: true,
    mapping: REMINGTON_CBI_MAPPING,
  },
  phonetic: {
    id: 'phonetic',
    name: 'Hindi Phonetic (Transliteration)',
    nameHi: 'हिंदी फ़ोनेटिक (अंग्रेजी से हिंदी)',
    shortName: 'Phonetic',
    encoding: 'unicode',
    category: 'unicode',
    description: 'Type Hindi easily using English sounds (e.g. "namaste" → "नमस्ते", "bharat" → "भारत").',
    descriptionHi: 'अंग्रेजी ध्वनि से आसानी से हिंदी टाइप करें (जैसे "namaste" → "नमस्ते", "bharat" → "भारत")।',
    compatibleFonts: ['noto_sans_devanagari', 'mangal', 'nirmala_ui', 'noto_serif_devanagari'],
    defaultFont: 'noto_sans_devanagari',
    examSupport: ['Practice', 'General Typing', 'Beginners'],
    verified: true,
    useComposition: true,
    mapping: PHONETIC_MAPPING,
  },
  krutidev_010: {
    id: 'krutidev_010',
    name: 'Kruti Dev 010 (Legacy)',
    nameHi: 'कृति देव 010 (लेगेसी)',
    shortName: 'Kruti Dev 010',
    encoding: 'krutidev',
    category: 'legacy',
    description: 'Legacy non-Unicode typewriter layout popular in MP, UP, Rajasthan & Bihar exams (works in-browser with Unicode preview adapter).',
    descriptionHi: 'MP, UP, राजस्थान और बिहार परीक्षाओं में लोकप्रिय लेगेसी लेआउट (यूनिकोड एडाप्टर के साथ ब्राउज़र में तुरंत काम करता है)।',
    compatibleFonts: ['krutidev_010', 'mangal', 'noto_sans_devanagari'],
    defaultFont: 'krutidev_010',
    examSupport: ['MP High Court', 'UP Police', 'RSSB', 'CRPF'],
    verified: true,
    mapping: KRUTIDEV_010_MAPPING,
  },
  devlys_010: {
    id: 'devlys_010',
    name: 'DevLys 010 (Legacy)',
    nameHi: 'देवलीस 010 (लेगेसी)',
    shortName: 'DevLys 010',
    encoding: 'devlys',
    category: 'legacy',
    description: 'Legacy DevLys 010 typewriter layout used in Rajasthan & UP exams (works in-browser with Unicode preview adapter).',
    descriptionHi: 'राजस्थान और UP परीक्षाओं में प्रयुक्त लेगेसी देवलीस 010 लेआउट (यूनिकोड एडाप्टर के साथ)।',
    compatibleFonts: ['devlys_010', 'mangal', 'noto_sans_devanagari'],
    defaultFont: 'devlys_010',
    examSupport: ['Rajasthan RSMSSB', 'LDC', 'UPSSSC'],
    verified: true,
    mapping: DEVLYS_010_MAPPING,
  },
};

export const HINDI_LAYOUT_LIST: HindiLayoutDefinition[] = Object.values(HINDI_LAYOUTS);

export const UNICODE_LAYOUT_LIST: HindiLayoutDefinition[] = HINDI_LAYOUT_LIST.filter(
  (l) => l.category === 'unicode'
);

export const LEGACY_LAYOUT_LIST: HindiLayoutDefinition[] = HINDI_LAYOUT_LIST.filter(
  (l) => l.category === 'legacy'
);

export function getLayoutDefinition(layoutId: HindiLayoutId): HindiLayoutDefinition {
  return HINDI_LAYOUTS[layoutId] || HINDI_LAYOUTS.remington_gail;
}

/** Physical keyboard rows ordered by standard US ANSI KeyboardEvent.code */
export const KEYBOARD_ROWS_CODES: Array<Array<{ code: string; label?: string; width?: string; isSpecial?: boolean; finger?: FingerId }>> = [
  [
    { code: 'Backquote' },
    { code: 'Digit1' }, { code: 'Digit2' }, { code: 'Digit3' }, { code: 'Digit4' },
    { code: 'Digit5' }, { code: 'Digit6' }, { code: 'Digit7' }, { code: 'Digit8' },
    { code: 'Digit9' }, { code: 'Digit0' }, { code: 'Minus' }, { code: 'Equal' },
    { code: 'Backspace', label: 'Backspace', width: 'w-20', isSpecial: true, finger: 'rightPinky' },
  ],
  [
    { code: 'Tab', label: 'Tab', width: 'w-14', isSpecial: true, finger: 'leftPinky' },
    { code: 'KeyQ' }, { code: 'KeyW' }, { code: 'KeyE' }, { code: 'KeyR' }, { code: 'KeyT' },
    { code: 'KeyY' }, { code: 'KeyU' }, { code: 'KeyI' }, { code: 'KeyO' }, { code: 'KeyP' },
    { code: 'BracketLeft' }, { code: 'BracketRight' }, { code: 'Backslash', width: 'w-14' },
  ],
  [
    { code: 'CapsLock', label: 'Caps', width: 'w-16', isSpecial: true, finger: 'leftPinky' },
    { code: 'KeyA' }, { code: 'KeyS' }, { code: 'KeyD' }, { code: 'KeyF' }, { code: 'KeyG' },
    { code: 'KeyH' }, { code: 'KeyJ' }, { code: 'KeyK' }, { code: 'KeyL' },
    { code: 'Semicolon' }, { code: 'Quote' },
    { code: 'Enter', label: 'Enter', width: 'w-20', isSpecial: true, finger: 'rightPinky' },
  ],
  [
    { code: 'ShiftLeft', label: 'Shift', width: 'w-24', isSpecial: true, finger: 'leftPinky' },
    { code: 'KeyZ' }, { code: 'KeyX' }, { code: 'KeyC' }, { code: 'KeyV' }, { code: 'KeyB' },
    { code: 'KeyN' }, { code: 'KeyM' }, { code: 'Comma' }, { code: 'Period' }, { code: 'Slash' },
    { code: 'ShiftRight', label: 'Shift', width: 'w-24', isSpecial: true, finger: 'rightPinky' },
  ],
  [
    { code: 'ControlLeft', label: 'Ctrl', width: 'w-14', isSpecial: true, finger: 'leftPinky' },
    { code: 'AltLeft', label: 'Alt', width: 'w-12', isSpecial: true, finger: 'leftPinky' },
    { code: 'Space', label: 'Space', width: 'flex-1 min-w-[160px]', isSpecial: true, finger: 'thumb' },
    { code: 'AltRight', label: 'AltGr', width: 'w-14', isSpecial: true, finger: 'rightPinky' },
    { code: 'ControlRight', label: 'Ctrl', width: 'w-14', isSpecial: true, finger: 'rightPinky' },
  ],
];
