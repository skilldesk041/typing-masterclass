/**
 * Hindi Phonetic Transliteration / Composition Engine
 * Converts Roman/English keystrokes into Devanagari Unicode in real time.
 * Works completely in-browser with zero OS IME dependency.
 */

const VOWELS_INDEPENDENT: Record<string, string> = {
  a: 'अ',
  aa: 'आ',
  A: 'आ',
  i: 'इ',
  ee: 'ई',
  ii: 'ई',
  I: 'ई',
  u: 'उ',
  oo: 'ऊ',
  uu: 'ऊ',
  U: 'ऊ',
  R: 'ऋ',
  Ri: 'ऋ',
  e: 'ए',
  ai: 'ऐ',
  E: 'ऐ',
  o: 'ओ',
  au: 'औ',
  ou: 'औ',
  O: 'औ',
};

const VOWELS_MATRA: Record<string, string> = {
  a: '', // inherent vowel
  aa: 'ा',
  A: 'ा',
  i: 'ि',
  ee: 'ी',
  ii: 'ी',
  I: 'ी',
  u: 'ु',
  oo: 'ू',
  uu: 'ू',
  U: 'ू',
  R: 'ृ',
  Ri: 'ृ',
  e: 'े',
  ai: 'ै',
  E: 'ै',
  o: 'ो',
  au: 'ौ',
  ou: 'ौ',
  O: 'ौ',
};

const CONSONANTS: Record<string, string> = {
  // Multi-char first
  ksh: 'क्ष',
  ksH: 'क्ष',
  gya: 'ज्ञ',
  gy: 'ज्ञ',
  dny: 'ज्ञ',
  shr: 'श्र',
  tr: 'त्र',
  kh: 'ख',
  gh: 'घ',
  chh: 'छ',
  Ch: 'छ',
  ch: 'च',
  jh: 'झ',
  Th: 'ठ',
  Dh: 'ढ',
  th: 'थ',
  dh: 'ध',
  ph: 'फ',
  bh: 'भ',
  sh: 'श',
  Sh: 'ष',
  // Nukta consonants
  q: 'क़',
  K: 'ख़',
  G: 'ग़',
  z: 'ज़',
  Z: 'ज़',
  f: 'फ़',
  F: 'फ़',
  // Single consonants
  k: 'क',
  g: 'ग',
  c: 'च',
  C: 'छ',
  j: 'ज',
  J: 'झ',
  T: 'ट',
  D: 'ड',
  N: 'ण',
  t: 'त',
  d: 'द',
  n: 'न',
  p: 'प',
  b: 'ब',
  B: 'भ',
  m: 'म',
  y: 'य',
  r: 'र',
  l: 'ल',
  L: 'ळ',
  v: 'व',
  w: 'व',
  s: 'स',
  S: 'श',
  h: 'ह',
};

const SPECIAL_TOKENS: Record<string, string> = {
  M: 'ं',
  H: 'ः',
  '~': '्',
  '^': 'ँ',
  '.': '।',
  '..': '॥',
  OM: 'ॐ',
  om: 'ॐ',
};

const DIGITS_MAP: Record<string, string> = {
  '0': '०',
  '1': '१',
  '2': '२',
  '3': '३',
  '4': '४',
  '5': '५',
  '6': '६',
  '7': '७',
  '8': '८',
  '9': '९',
};

/**
 * Transliterates an ASCII phonetic buffer (single word or syllable) into Unicode Devanagari.
 */
export function transliteratePhonetic(input: string): string {
  if (!input) return '';

  let result = '';
  let i = 0;
  let lastWasConsonant = false;

  while (i < input.length) {
    // Special tokens (2-char then 1-char)
    const two = input.slice(i, i + 2);
    if (SPECIAL_TOKENS[two]) {
      result += SPECIAL_TOKENS[two];
      i += 2;
      lastWasConsonant = false;
      continue;
    }

    // Try matching longest consonant first (3, 2, 1 chars)
    let matchedConsonant = '';
    let matchedLen = 0;
    for (const len of [3, 2, 1]) {
      const slice = input.slice(i, i + len);
      if (slice.length === len && CONSONANTS[slice]) {
        // Avoid treating 'a'/'i'/'u' combinations or 'gy' edge cases incorrectly
        if (slice === 'gya') {
          matchedConsonant = 'ज्ञ';
          matchedLen = 3;
          break;
        }
        matchedConsonant = CONSONANTS[slice];
        matchedLen = len;
        break;
      }
    }

    if (matchedConsonant) {
      if (lastWasConsonant) {
        // Insert halant between consecutive consonants for conjuncts unless previous already has halant
        if (!result.endsWith('्')) {
          result += '्';
        }
      }
      result += matchedConsonant;
      i += matchedLen;
      lastWasConsonant = true;
      continue;
    }

    // Try matching vowel (2-char then 1-char)
    let matchedVowel = '';
    let vowelLen = 0;
    for (const len of [2, 1]) {
      const slice = input.slice(i, i + len);
      if (slice.length === len && VOWELS_INDEPENDENT[slice]) {
        matchedVowel = slice;
        vowelLen = len;
        break;
      }
    }

    if (matchedVowel) {
      if (lastWasConsonant) {
        result += VOWELS_MATRA[matchedVowel] ?? '';
        lastWasConsonant = false;
      } else {
        result += VOWELS_INDEPENDENT[matchedVowel];
        lastWasConsonant = false;
      }
      i += vowelLen;
      continue;
    }

    const ch = input[i];
    if (SPECIAL_TOKENS[ch]) {
      result += SPECIAL_TOKENS[ch];
      lastWasConsonant = false;
      i++;
      continue;
    }

    if (DIGITS_MAP[ch]) {
      result += DIGITS_MAP[ch];
      lastWasConsonant = false;
      i++;
      continue;
    }

    result += ch;
    lastWasConsonant = false;
    i++;
  }

  return result;
}
