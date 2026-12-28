import { describe, it, expect } from 'vitest';
import { detectPlatform, getPlatformMeta, PLATFORM_LIST } from './platformDetection';

describe('PWA Platform Detection', () => {
  it('detects Windows + Microsoft Edge', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0'
    );
    expect(info.platform).toBe('windows');
    expect(info.browser).toBe('edge');
    expect(info.supportsBeforeInstallPromptLikely).toBe(true);
  });

  it('detects Android + Google Chrome', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
    );
    expect(info.platform).toBe('android');
    expect(info.browser).toBe('chrome');
    expect(info.deviceKind).toBe('mobile');
  });

  it('detects iPhone + Safari (manual install required)', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
    );
    expect(info.platform).toBe('ios');
    expect(info.isIOS).toBe(true);
    expect(info.browser).toBe('safari');
    expect(info.supportsBeforeInstallPromptLikely).toBe(false);
  });

  it('detects ChromeOS / Chromebook', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
    );
    expect(info.platform).toBe('chromebook');
    expect(info.browser).toBe('chrome');
  });

  it('detects Linux + Firefox (unsupported direct install)', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0'
    );
    expect(info.platform).toBe('linux');
    expect(info.browser).toBe('firefox');
    expect(info.supportsBeforeInstallPromptLikely).toBe(false);
  });

  it('detects macOS + Safari', () => {
    const info = detectPlatform(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
    );
    expect(info.platform).toBe('macos');
    expect(info.browser).toBe('safari');
  });

  it('provides metadata for all 6 selectable platforms', () => {
    expect(PLATFORM_LIST.length).toBe(6);
    for (const p of PLATFORM_LIST) {
      expect(getPlatformMeta(p.id).heading).toBeTruthy();
      expect(getPlatformMeta(p.id).compatibleBrowsers.length).toBeGreaterThan(0);
    }
  });
});
