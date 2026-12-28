import { describe, it, expect } from 'vitest';
import {
  DOTTED_CIRCLE,
  HINDI_LAYOUT_LIST,
  evaluateHindiInput,
  findKeysForCharacter,
  formatMatraForDisplay,
  generateHindiLessonsForLayout,
  getCompatibleFonts,
  getNextKeyHint,
  normalizeHindi,
  resolveKeyOutput,
  segmentGraphemes,
  transliteratePhonetic,
  unicodeToLegacy,
} from './index';

describe('Hindi Keyboard Layout Registry & Engine', () => {
  it('exposes all 7 verified Unicode and Legacy Hindi layouts', () => {
    const ids = HINDI_LAYOUT_LIST.map((l) => l.id);
    expect(ids).toContain('inscript');
    expect(ids).toContain('inscript2');
    expect(ids).toContain('remington_gail');
    expect(ids).toContain('remington_cbi');
    expect(ids).toContain('phonetic');
    expect(ids).toContain('krutidev_010');
    expect(ids).toContain('devlys_010');
  });

  it('resolves BIS InScript normal, shift, and AltGr keys accurately', () => {
    expect(resolveKeyOutput('inscript', 'KeyK', { shift: false, altGr: false })?.output).toBe('क');
    expect(resolveKeyOutput('inscript', 'KeyK', { shift: true, altGr: false })?.output).toBe('ख');
    expect(resolveKeyOutput('inscript', 'KeyD', { shift: false, altGr: false })?.output).toBe('्');
    expect(resolveKeyOutput('inscript', 'KeyD', { shift: true, altGr: false })?.output).toBe('अ');
    expect(resolveKeyOutput('inscript', 'Digit1', { shift: false, altGr: true })?.output).toBe('१');
    expect(resolveKeyOutput('inscript', 'Digit7', { shift: true, altGr: false })?.output).toBe('क्ष');
  });

  it('resolves InScript 2 AltGr currency and nukta extensions', () => {
    expect(resolveKeyOutput('inscript2', 'Digit4', { shift: false, altGr: true })?.output).toBe('₹');
    expect(resolveKeyOutput('inscript2', 'KeyK', { shift: false, altGr: true })?.output).toBe('क़');
    expect(resolveKeyOutput('inscript2', 'KeyP', { shift: false, altGr: true })?.output).toBe('ज़');
  });

  it('resolves Remington GAIL and CBI keys accurately', () => {
    expect(resolveKeyOutput('remington_gail', 'KeyD', { shift: false, altGr: false })?.output).toBe('क');
    expect(resolveKeyOutput('remington_gail', 'KeyD', { shift: true, altGr: false })?.output).toBe('क्');
    expect(resolveKeyOutput('remington_gail', 'KeyF', { shift: false, altGr: false })?.output).toBe('ि');
    expect(resolveKeyOutput('remington_gail', 'KeyK', { shift: false, altGr: false })?.output).toBe('ा');
    expect(resolveKeyOutput('remington_gail', 'KeyJ', { shift: false, altGr: false })?.output).toBe('र');
    expect(resolveKeyOutput('remington_cbi', 'KeyZ', { shift: false, altGr: false })?.output).toBe('र्');
    expect(resolveKeyOutput('remington_gail', 'KeyZ', { shift: false, altGr: false })?.output).toBe('्र');
  });

  it('only returns compatible fonts per encoding', () => {
    const unicodeFonts = getCompatibleFonts('unicode');
    expect(unicodeFonts.every((f) => f.encoding === 'unicode')).toBe(true);
    expect(unicodeFonts.some((f) => f.id === 'mangal')).toBe(true);
    expect(unicodeFonts.some((f) => f.id === 'krutidev_010')).toBe(false);

    const krutiFonts = getCompatibleFonts('krutidev');
    expect(krutiFonts.some((f) => f.id === 'krutidev_010')).toBe(true);
  });

  it('converts Unicode to legacy Kruti Dev encoding with short-i reordering', () => {
    expect(unicodeToLegacy('कमल', 'krutidev')).toBe('dey');
    expect(unicodeToLegacy('कि', 'krutidev')).toBe('fd');
    expect(unicodeToLegacy('कमल', 'unicode')).toBe('कमल');
  });
});

describe('Hindi Phonetic Composition Engine', () => {
  it('transliterates common Hindi words accurately', () => {
    expect(transliteratePhonetic('namaste')).toBe('नमस्ते');
    expect(transliteratePhonetic('bharat')).toBe('भरत');
    expect(transliteratePhonetic('bhaarat')).toBe('भारत');
    expect(transliteratePhonetic('kamal')).toBe('कमल');
    expect(transliteratePhonetic('123')).toBe('१२३');
    expect(transliteratePhonetic('.')).toBe('।');
  });
});

describe('Hindi Unicode, Grapheme Segmentation & Evaluation', () => {
  it('adds dotted circle only for standalone matra display', () => {
    expect(formatMatraForDisplay('ि')).toBe(`${DOTTED_CIRCLE}ि`);
    expect(formatMatraForDisplay('ा')).toBe(`${DOTTED_CIRCLE}ा`);
    expect(formatMatraForDisplay('क')).toBe('क');
  });

  it('segments Devanagari graphemes properly', () => {
    const g = segmentGraphemes('कमल');
    expect(g).toEqual(['क', 'म', 'ल']);
    const withMatra = segmentGraphemes('किताब');
    expect(withMatra.length).toBe(3);
  });

  it('evaluates Hindi input with grapheme-aware accuracy and matra error detection', () => {
    const perfect = evaluateHindiInput('भारत महान देश है', 'भारत महान देश है', 60);
    expect(perfect.accuracy).toBe(100);
    expect(perfect.errors).toBe(0);
    expect(perfect.matraErrors).toBe(0);

    const matraMistake = evaluateHindiInput('किताब', 'कीताब', 60);
    expect(matraMistake.errors).toBe(1);
    expect(matraMistake.matraErrors).toBe(1);
    expect(matraMistake.accuracy).toBeLessThan(100);
  });

  it('normalizes Hindi strings to NFC', () => {
    expect(normalizeHindi('क\u093F')).toBe('कि');
  });
});

describe('Reverse Lookup & Layout-Aware Lessons', () => {
  it('finds physical key hints for characters', () => {
    const hint = getNextKeyHint('remington_gail', 'क', '');
    expect(hint?.label).toBe('D');
    expect(hint?.shift).toBe(false);

    const inscriptMatches = findKeysForCharacter('inscript', 'ख');
    expect(inscriptMatches[0]?.label).toBe('K');
    expect(inscriptMatches[0]?.shift).toBe(true);
  });

  it('generates structured lessons for every Hindi layout', () => {
    for (const layout of HINDI_LAYOUT_LIST) {
      const lessons = generateHindiLessonsForLayout(layout.id);
      expect(lessons.length).toBeGreaterThanOrEqual(12);
      expect(lessons.some((l) => l.level === 'beginner')).toBe(true);
      expect(lessons.some((l) => l.level === 'intermediate')).toBe(true);
      expect(lessons.some((l) => l.level === 'advanced')).toBe(true);
    }
  });
});
