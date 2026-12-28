import { getLayoutDefinition } from './layouts';
import { HindiLayoutId, KeyMapping, NextKeyHint } from './types';
import { formatMatraForDisplay, normalizeHindi } from './unicode';

export interface MappedKeyOutput {
  output: string;
  shiftUsed: boolean;
  altGrUsed: boolean;
  mapping: KeyMapping;
}

/**
 * Resolve a physical key event (KeyboardEvent.code + modifiers) to the Hindi character
 * for the selected layout. Works even when OS keyboard is set to English US!
 */
export function resolveKeyOutput(
  layoutId: HindiLayoutId,
  code: string,
  options: { shift: boolean; altGr: boolean; capsLock?: boolean }
): MappedKeyOutput | null {
  const layout = getLayoutDefinition(layoutId);
  const mapping = layout.mapping[code];
  if (!mapping) return null;

  // For Hindi layouts, CapsLock behaves as normal unless explicitly paired with Shift
  const isShifted = options.shift;
  const isAltGr = options.altGr;

  if (isAltGr && isShifted && mapping.shiftAltGr) {
    return { output: mapping.shiftAltGr, shiftUsed: true, altGrUsed: true, mapping };
  }
  if (isAltGr && mapping.altGr) {
    return { output: mapping.altGr, shiftUsed: false, altGrUsed: true, mapping };
  }
  if (isShifted && mapping.shift) {
    return { output: mapping.shift, shiftUsed: true, altGrUsed: false, mapping };
  }
  return { output: mapping.normal, shiftUsed: false, altGrUsed: false, mapping };
}

/**
 * Reverse lookup: find all physical key combinations in a layout that produce a given Hindi character.
 * Used by Keyboard Guide search and Virtual Keyboard next-key highlighting.
 */
export function findKeysForCharacter(
  layoutId: HindiLayoutId,
  targetChar: string
): NextKeyHint[] {
  const norm = normalizeHindi(targetChar);
  if (!norm) return [];

  if (norm === ' ') {
    return [
      {
        code: 'Space',
        label: 'Space',
        char: ' ',
        displayChar: 'Space',
        shift: false,
        altGr: false,
        finger: 'thumb',
      },
    ];
  }

  const layout = getLayoutDefinition(layoutId);
  const matches: NextKeyHint[] = [];

  for (const mapping of Object.values(layout.mapping)) {
    if (normalizeHindi(mapping.normal) === norm) {
      matches.push({
        code: mapping.code,
        label: mapping.label,
        char: mapping.normal,
        displayChar: formatMatraForDisplay(mapping.normal),
        shift: false,
        altGr: false,
        finger: mapping.finger,
      });
    } else if (mapping.shift && normalizeHindi(mapping.shift) === norm) {
      matches.push({
        code: mapping.code,
        label: mapping.label,
        char: mapping.shift,
        displayChar: formatMatraForDisplay(mapping.shift),
        shift: true,
        altGr: false,
        finger: mapping.finger,
      });
    } else if (mapping.altGr && normalizeHindi(mapping.altGr) === norm) {
      matches.push({
        code: mapping.code,
        label: mapping.label,
        char: mapping.altGr,
        displayChar: formatMatraForDisplay(mapping.altGr),
        shift: false,
        altGr: true,
        finger: mapping.finger,
      });
    }
  }

  return matches;
}

/**
 * Determine the next required physical key hint for a user typing `target` given `currentInput`.
 */
export function getNextKeyHint(
  layoutId: HindiLayoutId,
  target: string,
  currentInput: string
): NextKeyHint | null {
  const normTarget = normalizeHindi(target);
  const normInput = normalizeHindi(currentInput);

  if (normInput.length >= normTarget.length) return null;

  const targetChars = Array.from(normTarget);
  const inputChars = Array.from(normInput);

  // Find first differing position or next code point
  let nextIdx = inputChars.length;
  for (let i = 0; i < inputChars.length; i++) {
    if (inputChars[i] !== targetChars[i]) {
      nextIdx = i;
      break;
    }
  }

  if (nextIdx >= targetChars.length) return null;

  // Try 2-char conjunct match first (e.g. 'क्ष', 'त्र', 'ज्ञ', 'श्र', 'क्र')
  const twoChar = targetChars.slice(nextIdx, nextIdx + 2).join('');
  if (twoChar.length === 2) {
    const twoMatches = findKeysForCharacter(layoutId, twoChar);
    if (twoMatches.length > 0) return twoMatches[0];
  }

  const nextChar = targetChars[nextIdx];
  const matches = findKeysForCharacter(layoutId, nextChar);
  return matches[0] || null;
}

/**
 * Insert text into an input/textarea value respecting current selectionStart/selectionEnd.
 */
export function insertAtCursor(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  insertion: string
): { newValue: string; newCursor: number } {
  const before = value.slice(0, selectionStart);
  const after = value.slice(selectionEnd);
  const newValue = normalizeHindi(before + insertion + after);
  const newCursor = (before + insertion).length;
  return { newValue, newCursor };
}
