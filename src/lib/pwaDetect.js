// Intelligent Cross-Platform & Browser Capability Detection

export const CANONICAL_DOWNLOAD_URL = 'https://ztypers.vercel.app/download';

export function detectEnvironment() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      platform: 'unknown',
      platformLabel: 'Unknown',
      browser: 'Unknown',
      isInAppBrowser: false,
      inAppName: '',
      isStandalone: false,
      isIOS: false,
      isIPadOS: false,
      isAndroid: false,
    };
  }

  const ua = navigator.userAgent || '';
  const platformHint = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();
  const maxTouch = navigator.maxTouchPoints || 0;

  // Standalone detection
  const isStandalone = Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );

  // In-app browser detection
  let isInAppBrowser = false;
  let inAppName = '';
  if (/Instagram/i.test(ua)) { isInAppBrowser = true; inAppName = 'Instagram'; }
  else if (/FBAN|FBAV/i.test(ua)) { isInAppBrowser = true; inAppName = 'Facebook'; }
  else if (/WhatsApp/i.test(ua)) { isInAppBrowser = true; inAppName = 'WhatsApp'; }
  else if (/; wv\)/i.test(ua)) { isInAppBrowser = true; inAppName = 'In-App Browser'; }

  // OS / Platform detection (handles iPadOS desktop UA)
  const isIPadOS = /Macintosh/i.test(ua) && maxTouch > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  const isAndroid = /Android/i.test(ua);

  let platform = 'unknown';
  let platformLabel = 'Other Device';
  if (isAndroid) {
    platform = 'android';
    platformLabel = 'Android';
  } else if (isIOS) {
    platform = 'ios';
    platformLabel = isIPadOS || /iPad/i.test(ua) ? 'iPad (iPadOS)' : 'iPhone (iOS)';
  } else if (/CrOS/i.test(ua) || platformHint.includes('chrome os')) {
    platform = 'chromeos';
    platformLabel = 'Chromebook';
  } else if (/Win/i.test(ua) || platformHint.includes('win')) {
    platform = 'windows';
    platformLabel = 'Windows';
  } else if (/Mac/i.test(ua) || platformHint.includes('mac')) {
    platform = 'macos';
    platformLabel = 'macOS';
  } else if (/Linux/i.test(ua) || platformHint.includes('linux')) {
    platform = 'linux';
    platformLabel = 'Linux';
  }

  // Browser detection
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox/i.test(ua)) browser = 'Firefox';
  else if (/Chrome|CriOS/i.test(ua) && !/Edg\//i.test(ua)) browser = 'Google Chrome';
  else if (/Safari/i.test(ua) && !/Chrome|CriOS|Edg/i.test(ua)) browser = 'Safari';

  return {
    platform,
    platformLabel,
    browser,
    isInAppBrowser,
    inAppName,
    isStandalone,
    isIOS,
    isIPadOS,
    isAndroid,
  };
}
