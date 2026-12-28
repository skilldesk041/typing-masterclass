import { useCallback, useRef } from 'react';
import { HindiLayoutId } from './types';
import { getLayoutDefinition } from './layouts';
import { resolveKeyOutput, insertAtCursor } from './engine';
import { transliteratePhonetic } from './phonetic';
import { normalizeHindi } from './unicode';

interface UseHindiTypingInputOptions {
  enabled: boolean;
  layoutId: HindiLayoutId;
  value: string;
  onChange: (nextValue: string) => void;
  maxLength?: number;
  disableBackspace?: boolean;
  stopOnError?: boolean;
  targetText?: string;
  onKeyFeedback?: (code: string, char: string, isCorrect?: boolean) => void;
  onBackspace?: () => void;
  onShiftKey?: () => void;
}

/**
 * Unified React hook that attaches the browser-based Hindi keyboard mapping engine
 * to any <input> or <textarea> ONLY inside registered typing practice areas.
 *
 * Works when the OS keyboard is English US! Prevents duplicate characters from
 * native input events and supports Undo/Redo, selection, cursor movement,
 * Shift, AltGr, Space, Enter, Backspace, Delete, and Phonetic composition.
 */
export function useHindiTypingInput({
  enabled,
  layoutId,
  value,
  onChange,
  maxLength,
  disableBackspace = false,
  stopOnError = false,
  targetText,
  onKeyFeedback,
  onBackspace,
}: UseHindiTypingInputOptions) {
  const phoneticBufferRef = useRef<string>('');
  const phoneticStartRef = useRef<number>(0);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const valueRef = useRef(value);
  valueRef.current = value;

  const resetComposition = useCallback(() => {
    phoneticBufferRef.current = '';
    phoneticStartRef.current = 0;
  }, []);

  const commitChange = useCallback(
    (
      nextValue: string,
      el: HTMLInputElement | HTMLTextAreaElement | null,
      cursorPos?: number
    ) => {
      const normalized = normalizeHindi(nextValue);
      const bounded =
        typeof maxLength === 'number' ? normalized.slice(0, maxLength) : normalized;

      // Push undo history (capped at 50)
      if (bounded !== valueRef.current) {
        historyRef.current.push(valueRef.current);
        if (historyRef.current.length > 50) historyRef.current.shift();
        redoRef.current = [];
      }

      onChange(bounded);

      if (el && typeof cursorPos === 'number') {
        requestAnimationFrame(() => {
          try {
            const safePos = Math.min(cursorPos, bounded.length);
            el.setSelectionRange(safePos, safePos);
          } catch {
            // Some input types do not support setSelectionRange
          }
        });
      }
    },
    [maxLength, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (!enabled) return;

      const el = e.currentTarget;
      const start = el.selectionStart ?? valueRef.current.length;
      const end = el.selectionEnd ?? valueRef.current.length;

      // Allow Ctrl/Cmd shortcuts (copy, paste, select all, undo, redo)
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const isAltGr = e.getModifierState('AltGraph') || (e.ctrlKey && e.altKey);

      if (isCtrlOrMeta && !isAltGr) {
        if (e.code === 'KeyZ' && !e.shiftKey) {
          e.preventDefault();
          const prev = historyRef.current.pop();
          if (prev !== undefined) {
            redoRef.current.push(valueRef.current);
            onChange(prev);
            resetComposition();
          }
        } else if (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey)) {
          e.preventDefault();
          const next = redoRef.current.pop();
          if (next !== undefined) {
            historyRef.current.push(valueRef.current);
            onChange(next);
            resetComposition();
          }
        }
        return;
      }

      // Allow pure Alt shortcuts (not AltGr)
      if (e.altKey && !isAltGr) return;

      // Allow navigation keys
      if (
        [
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'Home',
          'End',
          'Tab',
          'Escape',
        ].includes(e.key)
      ) {
        if (phoneticBufferRef.current) resetComposition();
        return;
      }

      // Ignore standalone modifier keys
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph'].includes(e.key)) {
        return;
      }

      // Handle Backspace
      if (e.key === 'Backspace') {
        if (disableBackspace) {
          e.preventDefault();
          return;
        }
        onBackspace?.();

        const layout = getLayoutDefinition(layoutId);
        if (layout.useComposition && phoneticBufferRef.current.length > 0) {
          e.preventDefault();
          phoneticBufferRef.current = phoneticBufferRef.current.slice(0, -1);
          const before = valueRef.current.slice(0, phoneticStartRef.current);
          const after = valueRef.current.slice(end);
          const converted = transliteratePhonetic(phoneticBufferRef.current);
          commitChange(before + converted + after, el, before.length + converted.length);
          return;
        }
        // Let native backspace handle deletion smoothly for non-composition layouts
        return;
      }

      // Handle Delete
      if (e.key === 'Delete') {
        if (disableBackspace) {
          e.preventDefault();
          return;
        }
        return;
      }

      // Handle Space / Enter
      if (e.code === 'Space' || e.code === 'Enter') {
        if (e.code === 'Enter' && el.tagName === 'INPUT') {
          resetComposition();
          return;
        }
        e.preventDefault();
        resetComposition();
        const ch = e.code === 'Space' ? ' ' : '\n';
        const { newValue, newCursor } = insertAtCursor(valueRef.current, start, end, ch);
        commitChange(newValue, el, newCursor);
        onKeyFeedback?.(e.code, ch, targetText ? targetText[start] === ch : undefined);
        return;
      }

      const layout = getLayoutDefinition(layoutId);

      // Phonetic Composition Mode
      if (layout.useComposition) {
        if (e.key.length === 1 && /^[a-zA-Z0-9.~^]$/.test(e.key)) {
          e.preventDefault();
          if (phoneticBufferRef.current.length === 0) {
            phoneticStartRef.current = start;
          }
          const prevConverted = transliteratePhonetic(phoneticBufferRef.current);
          phoneticBufferRef.current += e.key;
          const nextConverted = transliteratePhonetic(phoneticBufferRef.current);

          const before = valueRef.current.slice(0, phoneticStartRef.current);
          const afterStart = phoneticStartRef.current + prevConverted.length;
          const after = valueRef.current.slice(Math.max(end, afterStart));
          const nextVal = before + nextConverted + after;
          commitChange(nextVal, el, before.length + nextConverted.length);
          onKeyFeedback?.(e.code, nextConverted, undefined);
          return;
        }
        return;
      }

      // Direct Physical Key Mapping (InScript, InScript 2, Remington GAIL, Remington CBI, Kruti Dev 010, DevLys 010)
      const resolved = resolveKeyOutput(layoutId, e.code, {
        shift: e.shiftKey,
        altGr: isAltGr,
        capsLock: e.getModifierState('CapsLock'),
      });

      if (resolved) {
        e.preventDefault();
        const { newValue, newCursor } = insertAtCursor(
          valueRef.current,
          start,
          end,
          resolved.output
        );

        let isCorrect: boolean | undefined;
        if (targetText) {
          const normTarget = normalizeHindi(targetText);
          isCorrect = normTarget.startsWith(newValue);
          if (stopOnError && !isCorrect) {
            onKeyFeedback?.(e.code, resolved.output, false);
            return;
          }
        }

        commitChange(newValue, el, newCursor);
        onKeyFeedback?.(e.code, resolved.output, isCorrect);
      }
    },
    [
      enabled,
      layoutId,
      disableBackspace,
      stopOnError,
      targetText,
      commitChange,
      onChange,
      onKeyFeedback,
      onBackspace,
      resetComposition,
    ]
  );

  /** Inject a character from the interactive touchscreen / virtual keyboard */
  const insertVirtualKey = useCallback(
    (char: string, code: string = 'Virtual', el?: HTMLInputElement | HTMLTextAreaElement | null) => {
      if (char === 'BACKSPACE') {
        if (disableBackspace) return;
        const next = valueRef.current.slice(0, -1);
        onBackspace?.();
        commitChange(next, el || null, next.length);
        return;
      }
      if (char === 'SPACE') {
        resetComposition();
        const start = el?.selectionStart ?? valueRef.current.length;
        const end = el?.selectionEnd ?? valueRef.current.length;
        const { newValue, newCursor } = insertAtCursor(valueRef.current, start, end, ' ');
        commitChange(newValue, el || null, newCursor);
        onKeyFeedback?.('Space', ' ', undefined);
        return;
      }
      if (char === 'ENTER') {
        resetComposition();
        if (el?.tagName === 'TEXTAREA') {
          const start = el.selectionStart ?? valueRef.current.length;
          const end = el.selectionEnd ?? valueRef.current.length;
          const { newValue, newCursor } = insertAtCursor(valueRef.current, start, end, '\n');
          commitChange(newValue, el, newCursor);
        }
        return;
      }

      const start = el?.selectionStart ?? valueRef.current.length;
      const end = el?.selectionEnd ?? valueRef.current.length;
      const { newValue, newCursor } = insertAtCursor(valueRef.current, start, end, char);
      commitChange(newValue, el || null, newCursor);
      onKeyFeedback?.(code, char, undefined);
    },
    [disableBackspace, commitChange, onBackspace, onKeyFeedback, resetComposition]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      // Allow paste, mobile virtual keyboard fallback, and native backspace
      const next = normalizeHindi(e.target.value);
      if (disableBackspace && next.length < valueRef.current.length) return;
      if (typeof maxLength === 'number' && next.length > maxLength) {
        onChange(next.slice(0, maxLength));
        return;
      }
      onChange(next);
    },
    [disableBackspace, maxLength, onChange]
  );

  return {
    handleKeyDown,
    handleChange,
    insertVirtualKey,
    resetComposition,
  };
}
