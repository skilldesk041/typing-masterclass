import { HindiEvaluationResult } from './types';

export const DOTTED_CIRCLE = '\u25CC'; // ◌

/** Unicode Devanagari combining marks / dependent vowel signs / matras */
const MATRA_AND_MARK_REGEX = /[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962-\u0963]/;
const STANDALONE_COMBINING_REGEX = /^[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962-\u0963]+$/;

/**
 * Normalize Hindi Unicode text to NFC so canonically equivalent sequences compare identically.
 */
export function normalizeHindi(text: string): string {
  if (!text) return '';
  return text.normalize('NFC');
}

/**
 * Returns true if the character contains a Devanagari combining mark / matra / halant / nukta / anusvara / chandrabindu.
 */
export function isMatraOrMark(char: string): boolean {
  if (!char) return false;
  return MATRA_AND_MARK_REGEX.test(char);
}

/**
 * Returns true if the string consists purely of combining marks (matras, halant, anusvara, chandrabindu, etc.).
 */
export function isStandaloneMatra(text: string): boolean {
  if (!text) return false;
  return STANDALONE_COMBINING_REGEX.test(text);
}

/**
 * Adds a dotted circle (◌) prefix ONLY for isolated visual display of matras/combining marks.
 * Never include this dotted circle in actual typing targets or user input values!
 */
export function formatMatraForDisplay(char: string): string {
  if (!char) return '';
  if (isStandaloneMatra(char)) {
    return DOTTED_CIRCLE + char;
  }
  return char;
}

/**
 * Segment Devanagari (and mixed) text into user-perceived grapheme clusters.
 * Uses Intl.Segmenter when available, with a safe Devanagari-aware fallback.
 */
export function segmentGraphemes(text: string): string[] {
  const normalized = normalizeHindi(text);
  if (!normalized) return [];

  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    try {
      const segmenter = new Intl.Segmenter('hi', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(normalized), (s) => s.segment);
    } catch {
      // Fallback below
    }
  }

  // Fallback: group consonant + halant + consonant + matras/marks
  const result: string[] = [];
  const chars = Array.from(normalized);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (result.length > 0 && isMatraOrMark(ch)) {
      result[result.length - 1] += ch;
    } else if (
      result.length > 0 &&
      result[result.length - 1].endsWith('\u094D') &&
      /[\u0915-\u0939\u0958-\u095F]/.test(ch)
    ) {
      result[result.length - 1] += ch;
    } else {
      result.push(ch);
    }
  }
  return result;
}

/**
 * Returns the string with its final Unicode code point removed (or grapheme cluster if requested).
 */
export function deleteLastCodePoint(text: string): string {
  const chars = Array.from(text);
  chars.pop();
  return chars.join('');
}

export function deleteLastGrapheme(text: string): string {
  const graphemes = segmentGraphemes(text);
  graphemes.pop();
  return graphemes.join('');
}

/**
 * Count Hindi words cleanly (handles danda '।', punctuation, multiple spaces).
 */
export function countHindiWords(text: string): number {
  const trimmed = normalizeHindi(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Evaluate Hindi typing accuracy and metrics using grapheme-aware comparison
 * instead of naive JavaScript UTF-16 string indexing.
 */
export function evaluateHindiInput(
  target: string,
  typed: string,
  elapsedSeconds: number,
  options?: {
    backspaceCount?: number;
    shiftErrors?: number;
  }
): HindiEvaluationResult {
  const normTarget = normalizeHindi(target);
  const normTyped = normalizeHindi(typed);

  const targetGraphemes = segmentGraphemes(normTarget);
  const typedGraphemes = segmentGraphemes(normTyped);

  let correctEntries = 0;
  let incorrectEntries = 0;
  let matraErrors = 0;

  const compareLen = Math.min(targetGraphemes.length, typedGraphemes.length);
  for (let i = 0; i < compareLen; i++) {
    const t = targetGraphemes[i];
    const u = typedGraphemes[i];
    if (t === u) {
      correctEntries++;
    } else {
      incorrectEntries++;
      // Check if base consonant matches but matra/mark differs
      const tBase = t.replace(new RegExp(MATRA_AND_MARK_REGEX.source, 'g'), '');
      const uBase = u.replace(new RegExp(MATRA_AND_MARK_REGEX.source, 'g'), '');
      if (tBase && tBase === uBase) {
        matraErrors++;
      } else if (isMatraOrMark(t) || isMatraOrMark(u)) {
        // Partial mark mismatch on syllable
        if (t[0] === u[0]) matraErrors++;
      }
    }
  }

  const extraEntries = Math.max(0, typedGraphemes.length - targetGraphemes.length);
  const missingEntries = Math.max(0, targetGraphemes.length - typedGraphemes.length);
  const errors = incorrectEntries + extraEntries;

  const totalTyped = typedGraphemes.length;
  const accuracy =
    totalTyped > 0
      ? Math.max(0, Math.min(100, Math.round((correctEntries / totalTyped) * 100)))
      : 100;

  const minutes = Math.max(elapsedSeconds, 1) / 60;
  const charCount = Array.from(normTyped).length;
  // Standard Hindi exam formula: 5 keystrokes/chars = 1 word
  const grossWords = charCount / 5;
  const netWords = Math.max(0, grossWords - errors);

  const grossWpm = elapsedSeconds > 0 ? Math.round(grossWords / minutes) : 0;
  const netWpm = elapsedSeconds > 0 ? Math.round(netWords / minutes) : 0;
  const cpm = elapsedSeconds > 0 ? Math.round(totalTyped / minutes) : 0;
  const kpm = elapsedSeconds > 0 ? Math.round(charCount / minutes) : 0;

  return {
    totalGraphemes: targetGraphemes.length,
    typedGraphemes: typedGraphemes.length,
    correctEntries,
    incorrectEntries,
    missingEntries,
    extraEntries,
    matraErrors,
    shiftErrors: options?.shiftErrors || 0,
    accuracy,
    grossWpm,
    netWpm,
    cpm,
    kpm,
    errors,
  };
}
