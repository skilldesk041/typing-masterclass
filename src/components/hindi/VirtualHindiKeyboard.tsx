import React, { useState } from 'react';
import {
  FINGER_LABELS,
  FingerId,
  HindiLayoutId,
  KEYBOARD_ROWS_CODES,
  VirtualKeyboardMode,
  getFontCssFamily,
  getLayoutDefinition,
} from '@/lib/hindi';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const FINGER_BG: Record<FingerId, string> = {
  leftPinky: 'border-rose-400/70 bg-rose-500/10 hover:bg-rose-500/20',
  leftRing: 'border-orange-400/70 bg-orange-500/10 hover:bg-orange-500/20',
  leftMiddle: 'border-amber-400/70 bg-amber-500/10 hover:bg-amber-500/20',
  leftIndex: 'border-emerald-400/70 bg-emerald-500/10 hover:bg-emerald-500/20',
  rightIndex: 'border-cyan-400/70 bg-cyan-500/10 hover:bg-cyan-500/20',
  rightMiddle: 'border-blue-400/70 bg-blue-500/10 hover:bg-blue-500/20',
  rightRing: 'border-violet-400/70 bg-violet-500/10 hover:bg-violet-500/20',
  rightPinky: 'border-pink-400/70 bg-pink-500/10 hover:bg-pink-500/20',
  thumb: 'border-border bg-muted/50 hover:bg-muted',
};

interface VirtualHindiKeyboardProps {
  layoutId: HindiLayoutId;
  fontId?: string;
  mode?: VirtualKeyboardMode;
  onModeChange?: (mode: VirtualKeyboardMode) => void;
  showFingerGuidance?: boolean;
  activeKeyCode?: string;
  nextKeyCode?: string;
  nextKeyShift?: boolean;
  nextKeyAltGr?: boolean;
  lastFeedback?: { code: string; correct: boolean } | null;
  onKeyPress?: (char: string, code: string) => void;
  compact?: boolean;
  showControls?: boolean;
  className?: string;
}

export const VirtualHindiKeyboard: React.FC<VirtualHindiKeyboardProps> = ({
  layoutId,
  fontId = 'mangal',
  mode = 'both',
  onModeChange,
  showFingerGuidance = true,
  activeKeyCode,
  nextKeyCode,
  nextKeyShift = false,
  nextKeyAltGr = false,
  lastFeedback,
  onKeyPress,
  compact = false,
  showControls = true,
  className,
}) => {
  const [shiftActive, setShiftActive] = useState(false);
  const [altGrActive, setAltGrActive] = useState(false);
  const [hoveredFinger, setHoveredFinger] = useState<FingerId | null>(null);

  if (mode === 'hidden') return null;

  const layout = getLayoutDefinition(layoutId);
  const fontFamily = getFontCssFamily(fontId);

  const effectiveShift = shiftActive || nextKeyShift;
  const effectiveAltGr = altGrActive || nextKeyAltGr;

  const handleKeyClick = (code: string, isSpecial?: boolean) => {
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      setShiftActive((s) => !s);
      return;
    }
    if (code === 'AltRight') {
      setAltGrActive((a) => !a);
      return;
    }
    if (code === 'Backspace') {
      onKeyPress?.('BACKSPACE', code);
      return;
    }
    if (code === 'Space') {
      onKeyPress?.('SPACE', code);
      return;
    }
    if (code === 'Enter') {
      onKeyPress?.('ENTER', code);
      return;
    }
    if (isSpecial) return;

    const mapping = layout.mapping[code];
    if (!mapping) return;

    let out = mapping.normal;
    if (effectiveAltGr && mapping.altGr) out = mapping.altGr;
    else if (effectiveShift && mapping.shift) out = mapping.shift;

    onKeyPress?.(out, code);
    if (shiftActive) setShiftActive(false);
    if (altGrActive) setAltGrActive(false);
  };

  return (
    <div
      className={cn(
        'w-full rounded-xl border border-border bg-card/80 p-2 sm:p-3 shadow-sm',
        className
      )}
    >
      {/* Top Toolbar */}
      {showControls && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="font-medium">
              {layout.shortName}
            </Badge>
            <Button
              type="button"
              size="sm"
              variant={effectiveShift ? 'default' : 'outline'}
              className="h-6 px-2 text-[11px]"
              onClick={() => setShiftActive((s) => !s)}
            >
              Shift
            </Button>
            {layout.id === 'inscript' || layout.id === 'inscript2' ? (
              <Button
                type="button"
                size="sm"
                variant={effectiveAltGr ? 'default' : 'outline'}
                className="h-6 px-2 text-[11px]"
                onClick={() => setAltGrActive((a) => !a)}
              >
                AltGr
              </Button>
            ) : null}
            {hoveredFinger && showFingerGuidance && (
              <span className="ml-1 text-[11px] font-medium text-primary">
                {FINGER_LABELS[hoveredFinger].hi} ({FINGER_LABELS[hoveredFinger].en})
              </span>
            )}
          </div>

          {onModeChange && (
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'both', label: 'EN+HI' },
                  { id: 'hindi', label: 'HI Only' },
                  { id: 'minimal', label: 'Minimal' },
                ] as Array<{ id: VirtualKeyboardMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onModeChange(opt.id)}
                  className={cn(
                    'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                    mode === opt.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scrollable Keyboard Container for small screens */}
      <div className="w-full overflow-x-auto pb-1">
        <div
          className={cn(
            'mx-auto flex flex-col gap-1',
            compact ? 'min-w-[580px]' : 'min-w-[660px] max-w-5xl'
          )}
        >
          {KEYBOARD_ROWS_CODES.map((row, rowIdx) => (
            <div key={rowIdx} className="flex w-full items-stretch justify-center gap-1">
              {row.map((keySpec) => {
                const mapping = layout.mapping[keySpec.code];
                const finger: FingerId = mapping?.finger || keySpec.finger || 'thumb';
                const isNext =
                  nextKeyCode === keySpec.code ||
                  (nextKeyShift && (keySpec.code === 'ShiftLeft' || keySpec.code === 'ShiftRight')) ||
                  (nextKeyAltGr && keySpec.code === 'AltRight');
                const isActive =
                  activeKeyCode === keySpec.code ||
                  (shiftActive && (keySpec.code === 'ShiftLeft' || keySpec.code === 'ShiftRight')) ||
                  (altGrActive && keySpec.code === 'AltRight');
                const feedbackMatch = lastFeedback?.code === keySpec.code;

                const mainChar = mapping
                  ? effectiveAltGr && mapping.altGr
                    ? mapping.altGr
                    : effectiveShift && mapping.shift
                      ? mapping.displayShift || mapping.shift
                      : mapping.displayNormal || mapping.normal
                  : keySpec.label || keySpec.code;

                const subEnLabel = mapping?.label;
                const shiftPreview =
                  mapping && !effectiveShift && !effectiveAltGr && mapping.shift
                    ? mapping.displayShift || mapping.shift
                    : undefined;

                const isHomeKey = keySpec.code === 'KeyF' || keySpec.code === 'KeyJ';

                return (
                  <button
                    key={keySpec.code}
                    type="button"
                    onClick={() => handleKeyClick(keySpec.code, keySpec.isSpecial)}
                    onMouseEnter={() => setHoveredFinger(finger)}
                    onMouseLeave={() => setHoveredFinger(null)}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-md border text-center transition-all select-none touch-manipulation active:scale-95',
                      compact ? 'h-9 text-[11px]' : 'h-11 sm:h-12 text-xs',
                      keySpec.width ? keySpec.width : 'flex-1 min-w-[34px]',
                      showFingerGuidance ? FINGER_BG[finger] : 'border-border bg-background hover:bg-muted',
                      isNext &&
                        'ring-2 ring-primary border-primary bg-primary/20 text-primary-foreground font-bold shadow-sm',
                      isActive && 'scale-95 bg-primary/30 border-primary',
                      feedbackMatch &&
                        (lastFeedback?.correct
                          ? 'bg-success/30 border-success'
                          : 'bg-destructive/30 border-destructive')
                    )}
                    title={
                      mapping
                        ? `${mapping.label}: ${mapping.displayNormal || mapping.normal}${
                            mapping.shift ? ` | Shift: ${mapping.displayShift || mapping.shift}` : ''
                          }${mapping.altGr ? ` | AltGr: ${mapping.altGr}` : ''}`
                        : keySpec.label
                    }
                  >
                    {/* Top-left English key label */}
                    {mode === 'both' && subEnLabel && !keySpec.isSpecial && (
                      <span className="absolute left-1 top-0.5 text-[8px] sm:text-[9px] font-mono text-muted-foreground leading-none">
                        {subEnLabel}
                      </span>
                    )}

                    {/* Top-right shift preview */}
                    {mode !== 'minimal' && shiftPreview && !keySpec.isSpecial && (
                      <span
                        className="absolute right-1 top-0.5 text-[8px] sm:text-[9px] text-muted-foreground/80 leading-none"
                        style={{ fontFamily }}
                      >
                        {shiftPreview}
                      </span>
                    )}

                    {/* Primary character */}
                    <span
                      className={cn(
                        'leading-tight font-semibold text-foreground',
                        keySpec.isSpecial
                          ? 'text-[10px] sm:text-xs font-medium'
                          : compact
                            ? 'text-sm mt-1'
                            : 'text-sm sm:text-base mt-1'
                      )}
                      style={{ fontFamily: keySpec.isSpecial ? undefined : fontFamily }}
                    >
                      {mainChar}
                    </span>

                    {/* Tactile bump indicator on F & J */}
                    {isHomeKey && (
                      <span className="absolute bottom-1 h-0.5 w-2.5 rounded-full bg-foreground/40" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Compact Finger Legend */}
      {showFingerGuidance && mode !== 'minimal' && !compact && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> L. Pinky
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-orange-500" /> L. Ring
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> L. Middle
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> L. Index
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-cyan-500" /> R. Index
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-500" /> R. Middle
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-violet-500" /> R. Ring
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-pink-500" /> R. Pinky
          </span>
        </div>
      )}
    </div>
  );
};

export default VirtualHindiKeyboard;
