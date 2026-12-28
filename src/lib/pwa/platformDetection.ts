export type PlatformId =
  | 'windows'
  | 'macos'
  | 'linux'
  | 'chromebook'
  | 'android'
  | 'ios'
  | 'unknown';

export type DeviceKind = 'desktop' | 'mobile' | 'tablet' | 'unknown';

export type BrowserId =
  | 'chrome'
  | 'edge'
  | 'safari'
  | 'firefox'
  | 'samsung'
  | 'brave'
  | 'opera'
  | 'in_app'
  | 'other';

export interface PlatformInfo {
  platform: PlatformId;
  platformLabel: string;
  osDetail: string;
  deviceKind: DeviceKind;
  browser: BrowserId;
  browserLabel: string;
  isStandalone: boolean;
  isIOS: boolean;
  isIPad: boolean;
  isInAppBrowser: boolean;
  supportsBeforeInstallPromptLikely: boolean;
  isSecureContext: boolean;
  uncertain: boolean;
}

export interface PlatformMeta {
  id: PlatformId;
  label: string;
  shortLabel: string;
  heading: string;
  tagline: string;
  requirements: string;
  compatibleBrowsers: string[];
  installNote: string;
}

export const PLATFORM_LIST: PlatformMeta[] = [
  {
    id: 'windows',
    label: 'Windows 10 / 11',
    shortLabel: 'Windows',
    heading: 'Download Typing Master for Windows',
    tagline: 'Launch Typing Master directly from your Start Menu, Desktop, or Taskbar.',
    requirements: 'Windows 10 or Windows 11 with Google Chrome, Microsoft Edge, or Brave.',
    compatibleBrowsers: ['Microsoft Edge', 'Google Chrome', 'Brave', 'Opera'],
    installNote: 'No separate .exe installer required. Install directly from your browser.',
  },
  {
    id: 'macos',
    label: 'macOS',
    shortLabel: 'macOS',
    heading: 'Download Typing Master for macOS',
    tagline: 'Run Typing Master as a standalone Mac app right from your Dock or Launchpad.',
    requirements: 'macOS with Safari 17+ (Add to Dock), Google Chrome, Edge, or Brave.',
    compatibleBrowsers: ['Safari 17+', 'Google Chrome', 'Microsoft Edge', 'Brave'],
    installNote: 'Chrome & Edge support direct install; Safari uses File → Add to Dock.',
  },
  {
    id: 'linux',
    label: 'Linux',
    shortLabel: 'Linux',
    heading: 'Download Typing Master for Linux',
    tagline: 'Install as a lightweight desktop web app from Chromium-based browsers.',
    requirements: 'Any Linux distribution with Google Chrome, Chromium, Edge, or Brave.',
    compatibleBrowsers: ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave'],
    installNote: 'Installs as a Progressive Web App (no DEB, RPM, or AppImage package required).',
  },
  {
    id: 'android',
    label: 'Android',
    shortLabel: 'Android',
    heading: 'Install Typing Master on Android',
    tagline: 'Add Typing Master to your Home Screen for full-screen typing practice.',
    requirements: 'Android 8+ with Google Chrome, Samsung Internet, Edge, or Brave.',
    compatibleBrowsers: ['Google Chrome', 'Samsung Internet', 'Microsoft Edge', 'Brave'],
    installNote: 'No APK download required. Installs securely through your browser.',
  },
  {
    id: 'ios',
    label: 'iPhone & iPad',
    shortLabel: 'iPhone / iPad',
    heading: 'Install Typing Master on iPhone & iPad',
    tagline: 'Add Typing Master to your Home Screen via Safari for an app-like experience.',
    requirements: 'iOS / iPadOS with Safari (or compatible browser with Share → Add to Home Screen).',
    compatibleBrowsers: ['Safari'],
    installNote: 'Apple requires adding web apps manually from the Share menu in Safari.',
  },
  {
    id: 'chromebook',
    label: 'Chromebook',
    shortLabel: 'Chromebook',
    heading: 'Install Typing Master on Chromebook',
    tagline: 'Pin Typing Master to your Shelf and open it like a native ChromeOS app.',
    requirements: 'ChromeOS with Google Chrome.',
    compatibleBrowsers: ['Google Chrome'],
    installNote: 'Install directly from the Chrome address bar icon or menu.',
  },
];

export function getPlatformMeta(id: PlatformId): PlatformMeta {
  return PLATFORM_LIST.find((p) => p.id === id) || PLATFORM_LIST[0];
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const mqStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const mqWco = window.matchMedia('(display-mode: window-controls-overlay)').matches;
    const mqMinUi = window.matchMedia('(display-mode: minimal-ui)').matches;
    const iosStandalone = Boolean((navigator as unknown as { standalone?: boolean }).standalone);
    return mqStandalone || mqWco || mqMinUi || iosStandalone;
  } catch {
    return false;
  }
}

export function detectPlatform(uaOverride?: string): PlatformInfo {
  if (typeof window === 'undefined' && !uaOverride) {
    return {
      platform: 'unknown',
      platformLabel: 'Desktop / Web',
      osDetail: 'Web Browser',
      deviceKind: 'unknown',
      browser: 'other',
      browserLabel: 'Browser',
      isStandalone: false,
      isIOS: false,
      isIPad: false,
      isInAppBrowser: false,
      supportsBeforeInstallPromptLikely: false,
      isSecureContext: true,
      uncertain: true,
    };
  }

  const ua = (uaOverride ?? navigator.userAgent ?? '').toLowerCase();
  const maxTouchPoints = !uaOverride && typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  const navPlatform = !uaOverride && typeof navigator !== 'undefined' ? (navigator.platform || '').toLowerCase() : '';

  // Detect UA Client Hints if available
  const uaData =
    !uaOverride && typeof navigator !== 'undefined'
      ? (navigator as unknown as { userAgentData?: { platform?: string; mobile?: boolean } }).userAgentData
      : undefined;
  const chPlatform = (uaData?.platform || '').toLowerCase();

  // Detect iPadOS (reports Macintosh UA with touch points > 1)
  const isIPad =
    /ipad/.test(ua) ||
    ((/macintosh/.test(ua) || navPlatform.includes('mac')) && maxTouchPoints > 1);
  const isIPhone = /iphone|ipod/.test(ua);
  const isIOS = isIPhone || isIPad;

  // Platform detection
  let platform: PlatformId = 'unknown';
  let platformLabel = 'Other Platform';
  let osDetail = 'Unknown OS';
  let deviceKind: DeviceKind = 'desktop';
  let uncertain = false;

  if (isIOS) {
    platform = 'ios';
    platformLabel = isIPad ? 'iPad' : 'iPhone';
    osDetail = isIPad ? 'iPadOS' : 'iOS';
    deviceKind = isIPad ? 'tablet' : 'mobile';
  } else if (/android/.test(ua) || chPlatform.includes('android')) {
    platform = 'android';
    platformLabel = 'Android';
    osDetail = 'Android';
    deviceKind = /mobile/.test(ua) ? 'mobile' : 'tablet';
  } else if (/cros/.test(ua) || chPlatform.includes('chrome os')) {
    platform = 'chromebook';
    platformLabel = 'Chromebook';
    osDetail = 'ChromeOS';
    deviceKind = 'desktop';
  } else if (/windows/.test(ua) || chPlatform.includes('win') || navPlatform.includes('win')) {
    platform = 'windows';
    platformLabel = 'Windows';
    osDetail = /windows nt 10\.0/.test(ua) ? 'Windows 10 / 11' : 'Windows';
    deviceKind = 'desktop';
  } else if (/macintosh|mac os x/.test(ua) || chPlatform.includes('mac') || navPlatform.includes('mac')) {
    platform = 'macos';
    platformLabel = 'macOS';
    osDetail = 'macOS';
    deviceKind = 'desktop';
  } else if (/linux|x11/.test(ua) || chPlatform.includes('linux') || navPlatform.includes('linux')) {
    platform = 'linux';
    platformLabel = 'Linux';
    osDetail = 'Linux';
    deviceKind = 'desktop';
  } else {
    uncertain = true;
  }

  // Browser detection
  let browser: BrowserId = 'other';
  let browserLabel = 'Browser';
  const isInAppBrowser =
    /fbav|fban|instagram|line\/|twitter|wv\)|micromessenger|snapchat|linkedinapp/i.test(ua);

  const isBrave =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as unknown as { brave?: { isBrave?: () => Promise<boolean> } }).brave);

  if (isInAppBrowser) {
    browser = 'in_app';
    browserLabel = 'In-App Browser';
  } else if (/edg\/|edga\/|edgios\//.test(ua)) {
    browser = 'edge';
    browserLabel = 'Microsoft Edge';
  } else if (/samsungbrowser/.test(ua)) {
    browser = 'samsung';
    browserLabel = 'Samsung Internet';
  } else if (/opr\/|opera/.test(ua)) {
    browser = 'opera';
    browserLabel = 'Opera';
  } else if (isBrave) {
    browser = 'brave';
    browserLabel = 'Brave';
  } else if (/firefox|fxios/.test(ua)) {
    browser = 'firefox';
    browserLabel = 'Firefox';
  } else if (/chrome|crios|chromium/.test(ua)) {
    browser = 'chrome';
    browserLabel = 'Google Chrome';
  } else if (/safari/.test(ua) && !/chrome|chromium|android/.test(ua)) {
    browser = 'safari';
    browserLabel = 'Safari';
  }

  const supportsBeforeInstallPromptLikely =
    !isIOS &&
    !isInAppBrowser &&
    (browser === 'chrome' ||
      browser === 'edge' ||
      browser === 'samsung' ||
      browser === 'brave' ||
      browser === 'opera');

  const isSecureContext =
    typeof window !== 'undefined'
      ? window.isSecureContext ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1'
      : true;

  return {
    platform,
    platformLabel,
    osDetail,
    deviceKind,
    browser,
    browserLabel,
    isStandalone: isRunningStandalone(),
    isIOS,
    isIPad,
    isInAppBrowser,
    supportsBeforeInstallPromptLikely,
    isSecureContext,
    uncertain,
  };
}

/**
 * Returns the public production origin used for QR codes & sharing.
 * Avoids generating localhost QR codes when testing locally.
 */
export function getPublicDownloadUrl(): string {
  const PRODUCTION_ORIGIN = 'https://typingmaster2.vercel.app';
  if (typeof window === 'undefined') return `${PRODUCTION_ORIGIN}/download`;
  const host = window.location.hostname;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local') ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  ) {
    return `${PRODUCTION_ORIGIN}/download`;
  }
  return `${window.location.origin}/download`;
}
