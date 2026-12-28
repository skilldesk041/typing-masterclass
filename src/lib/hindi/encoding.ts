/**
 * Dedicated adapter layer between Unicode Devanagari and Legacy encodings (Kruti Dev 010 / DevLys 010).
 * Keeps keyboard layout, font, and encoding strictly separated.
 *
 * NOTE: Full bidirectional Kruti Dev/DevLys conversion requires handling visual reordering of
 * short-i matra (ि -> f before consonant) and reph (र् -> Z after consonant/matras).
 */
import { HindiEncoding } from './types';

// Common verified Unicode -> Kruti Dev 010 character mappings
const UNICODE_TO_KRUTIDEV_MAP: Array<[string, string]> = [
  // Special conjuncts first
  ['क्ष', '{k'],
  ['त्र', '='],
  ['ज्ञ', 'K'],
  ['श्र', 'J'],
  ['द्ध', ')'],
  ['द्य', '|'],
  ['क्त', 'Dr'],
  ['क्र', 'Ø'],
  ['प्र', 'iz'],
  ['ग्र', 'xz'],
  ['त्र', '='],
  ['।', 'A'],
  ['ॐ', '¡'],
  ['़', '`'],
  ['ँ', '¡'],
  ['ं', 'a'],
  ['ः', '%'],
  // Independent vowels
  ['अ', 'v'],
  ['आ', 'vk'],
  ['इ', 'b'],
  ['ई', 'bZ'],
  ['उ', 'm'],
  ['ऊ', 'Å'],
  ['ऋ', '_'],
  ['ए', ','],
  ['ऐ', ',s'],
  ['ओ', 'vks'],
  ['औ', 'vkS'],
  // Consonants
  ['क', 'd'],
  ['ख', '[k'],
  ['ग', 'x'],
  ['घ', '?k'],
  ['ङ', '³'],
  ['च', 'p'],
  ['छ', 'N'],
  ['ज', 't'],
  ['झ', '>'],
  ['ञ', '¥'],
  ['ट', 'V'],
  ['ठ', 'B'],
  ['ड', 'M'],
  ['ढ', '<'],
  ['ण', '.k'],
  ['त', 'r'],
  ['थ', 'Fk'],
  ['द', 'n'],
  ['ध', '/k'],
  ['न', 'u'],
  ['प', 'i'],
  ['फ', 'Q'],
  ['ब', 'c'],
  ['भ', 'Hk'],
  ['म', 'e'],
  ['य', ';'],
  ['र', 'j'],
  ['ल', 'y'],
  ['व', 'o'],
  ['श', "'k"],
  ['ष', '"k'],
  ['स', 'l'],
  ['ह', 'g'],
  ['ळ', 'G'],
  // Dependent vowel signs (matras)
  ['ा', 'k'],
  ['ि', 'f'],
  ['ी', 'h'],
  ['ु', 'q'],
  ['ू', 'w'],
  ['ृ', '`'],
  ['े', 's'],
  ['ै', 'S'],
  ['ो', 'ks'],
  ['ौ', 'kS'],
  ['्', '~'],
  // Devanagari digits
  ['०', '0'],
  ['१', '1'],
  ['२', '2'],
  ['३', '3'],
  ['४', '4'],
  ['५', '5'],
  ['६', '6'],
  ['७', '7'],
  ['८', '8'],
  ['९', '9'],
];

/**
 * Convert Unicode Devanagari string into legacy Kruti Dev 010 / DevLys 010 byte sequence.
 * Reorders pre-base short-i matra (ि -> f) to visual order before the consonant.
 */
export function unicodeToLegacy(text: string, encoding: HindiEncoding): string {
  if (encoding === 'unicode' || !text) return text;

  // Step 1: Visual reorder of short-i matra: Consonant + ि -> ि + Consonant
  let reordered = text.replace(/([\u0915-\u0939\u0958-\u095F])\u093F/g, '\u093F$1');
  // Handle conjunct + ि: C + ् + C + ि -> ि + C + ् + C
  reordered = reordered.replace(
    /([\u0915-\u0939\u0958-\u095F]\u094D[\u0915-\u0939\u0958-\u095F])\u093F/g,
    '\u093F$1'
  );

  // Step 2: Apply mapping table (Kruti Dev 010 and DevLys 010 share the primary Remington codepage)
  let output = reordered;
  for (const [uni, leg] of UNICODE_TO_KRUTIDEV_MAP) {
    output = output.split(uni).join(leg);
  }
  return output;
}

/**
 * Returns a human-readable encoding badge label.
 */
export function getEncodingLabel(encoding: HindiEncoding): string {
  switch (encoding) {
    case 'unicode':
      return 'Unicode (UTF-8)';
    case 'krutidev':
      return 'Kruti Dev 010 (Legacy)';
    case 'devlys':
      return 'DevLys 010 (Legacy)';
  }
}

/**
 * Detect whether a legacy font is likely installed in the user's browser.
 * Used to fall back gracefully to Unicode Devanagari preview when the legacy TTF isn't present.
 */
export function isLegacyFontAvailable(fontName: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const testStr = 'abcdefghijklmnopqrstuvwxyz';
    ctx.font = '72px monospace';
    const baseWidth = ctx.measureText(testStr).width;
    ctx.font = `72px "${fontName}", monospace`;
    const testWidth = ctx.measureText(testStr).width;
    return testWidth !== baseWidth;
  } catch {
    return false;
  }
}
