import { describe, expect, it } from 'vitest';
import { computeWCOInsets, THEME_COLORS } from './windowControls';

describe('computeWCOInsets', () => {
  it('returns zero insets when overlay is not visible', () => {
    const result = computeWCOInsets(
      { x: 0, y: 0, width: 1142, height: 32 },
      1280,
      false
    );
    expect(result).toEqual({
      insetTop: 0,
      insetLeft: 0,
      insetRight: 0,
      titlebarHeight: 0,
    });
  });

  it('returns zero insets when rect is null or empty', () => {
    expect(computeWCOInsets(null, 1280, true)).toEqual({
      insetTop: 0,
      insetLeft: 0,
      insetRight: 0,
      titlebarHeight: 0,
    });
    expect(computeWCOInsets({ x: 0, y: 0, width: 0, height: 0 }, 1280, true)).toEqual({
      insetTop: 0,
      insetLeft: 0,
      insetRight: 0,
      titlebarHeight: 0,
    });
  });

  it('computes right inset for standard Windows desktop caption buttons', () => {
    const result = computeWCOInsets(
      { x: 0, y: 0, width: 1142, height: 36 },
      1280,
      true
    );
    expect(result).toEqual({
      insetTop: 0,
      insetLeft: 0,
      insetRight: 138,
      titlebarHeight: 36,
    });
  });

  it('computes left and top insets for macOS or scaled display geometry', () => {
    const result = computeWCOInsets(
      { x: 76, y: 4, width: 1100, height: 40 },
      1200,
      true
    );
    expect(result).toEqual({
      insetTop: 4,
      insetLeft: 76,
      insetRight: 24,
      titlebarHeight: 40,
    });
  });

  it('clamps negative rounding artifacts to zero', () => {
    const result = computeWCOInsets(
      { x: -1, y: -2, width: 1300, height: 32 },
      1280,
      true
    );
    expect(result.insetTop).toBe(0);
    expect(result.insetLeft).toBe(0);
    expect(result.insetRight).toBe(0);
    expect(result.titlebarHeight).toBe(32);
  });
});

describe('THEME_COLORS', () => {
  it('defines valid hex theme colors for light and dark modes', () => {
    expect(THEME_COLORS.light).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(THEME_COLORS.dark).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(THEME_COLORS.light).not.toBe(THEME_COLORS.dark);
  });
});
