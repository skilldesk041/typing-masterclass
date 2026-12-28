import { HindiEncoding, HindiFontOption } from './types';

export const HINDI_FONTS: HindiFontOption[] = [
  // Unicode Devanagari fonts
  {
    id: 'mangal',
    name: 'Mangal',
    cssFamily: 'Mangal, "Noto Sans Devanagari", "Nirmala UI", sans-serif',
    encoding: 'unicode',
    isSystem: true,
    description: 'Standard Windows Unicode Hindi font used in SSC, CPCT & central govt exams.',
    descriptionHi: 'SSC, CPCT और केंद्रीय सरकारी परीक्षाओं में प्रयुक्त मानक यूनिकोड हिंदी फ़ॉन्ट।',
  },
  {
    id: 'nirmala_ui',
    name: 'Nirmala UI',
    cssFamily: '"Nirmala UI", "Noto Sans Devanagari", Mangal, sans-serif',
    encoding: 'unicode',
    isSystem: true,
    description: 'Modern Windows Unicode font with crisp matra and conjunct rendering.',
    descriptionHi: 'स्पष्ट मात्रा और संयुक्ताक्षर रेंडरिंग वाला आधुनिक यूनिकोड फ़ॉन्ट।',
  },
  {
    id: 'noto_sans_devanagari',
    name: 'Noto Sans Devanagari',
    cssFamily: '"Noto Sans Devanagari", Mangal, "Nirmala UI", sans-serif',
    encoding: 'unicode',
    description: 'Google open-source Unicode Devanagari font — works identically on all devices.',
    descriptionHi: 'सभी डिवाइस पर एक समान दिखने वाला ओपन-सोर्स यूनिकोड देवनागरी फ़ॉन्ट।',
  },
  {
    id: 'noto_serif_devanagari',
    name: 'Noto Serif Devanagari',
    cssFamily: '"Noto Serif Devanagari", "Noto Sans Devanagari", serif',
    encoding: 'unicode',
    description: 'Classic serif Unicode Devanagari font ideal for long reading and office paragraphs.',
    descriptionHi: 'लंबे पैराग्राफ और कार्यालयी पाठ के लिए उपयुक्त क्लासिक सेरिफ़ यूनिकोड फ़ॉन्ट।',
  },
  // Legacy fonts (separate encoding adapter!)
  {
    id: 'krutidev_010',
    name: 'Kruti Dev 010 (Legacy)',
    cssFamily: '"Kruti Dev 010", "Noto Sans Devanagari", sans-serif',
    encoding: 'krutidev',
    isSystem: true,
    description: 'Legacy Remington-encoded font used in MP, UP, RJ & Bihar state exams (auto Unicode preview fallback).',
    descriptionHi: 'MP, UP, RJ और बिहार राज्य परीक्षाओं में प्रयुक्त लेगेसी फ़ॉन्ट (ऑटो यूनिकोड प्रीव्यू सपोर्ट)।',
  },
  {
    id: 'devlys_010',
    name: 'DevLys 010 (Legacy)',
    cssFamily: '"DevLys 010", "Noto Sans Devanagari", sans-serif',
    encoding: 'devlys',
    isSystem: true,
    description: 'Legacy DevLys-encoded font compatible with traditional Hindi typewriter typing (auto Unicode preview fallback).',
    descriptionHi: 'पारंपरिक हिंदी टाइपराइटर अभ्यास के लिए उपयुक्त लेगेसी फ़ॉन्ट (ऑटो यूनिकोड प्रीव्यू सपोर्ट)।',
  },
];

export const getFontById = (id: string): HindiFontOption => {
  return HINDI_FONTS.find((f) => f.id === id) || HINDI_FONTS[0];
};

export const getCompatibleFonts = (encoding: HindiEncoding): HindiFontOption[] => {
  if (encoding === 'unicode') {
    return HINDI_FONTS.filter((f) => f.encoding === 'unicode');
  }
  if (encoding === 'krutidev') {
    return HINDI_FONTS.filter((f) => f.encoding === 'krutidev' || f.encoding === 'unicode');
  }
  if (encoding === 'devlys') {
    return HINDI_FONTS.filter((f) => f.encoding === 'devlys' || f.encoding === 'unicode');
  }
  return HINDI_FONTS;
};

export const getFontCssFamily = (fontId: string): string => {
  return getFontById(fontId).cssFamily;
};
