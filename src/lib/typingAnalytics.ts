import jsPDF from "jspdf";
import { FingerId, HINDI_LAYOUT_LIST, HindiLayoutId, KEYBOARD_ROWS_CODES, getLayoutDefinition } from "@/lib/hindi";
import { getMissedKeysData } from "@/lib/missedKeysTracker";
import { getProgressData } from "@/lib/progressTracker";

export type AnalyticsLanguage = "en" | "hi" | "all";
export type AnalyticsLayout = "qwerty" | HindiLayoutId;
export type DateRangePreset = "today" | "7d" | "30d" | "90d" | "all" | "custom";
export type PracticeModeFilter = "all" | "test" | "lesson" | "game" | "drill" | "exam";
export type HeatmapMetricMode =
  | "errorRate"
  | "errorCount"
  | "usage"
  | "accuracy"
  | "responseTime"
  | "missed"
  | "extra";
export type TrendGrouping = "day" | "week" | "month";

export type TargetedPracticeMode =
  | "single-key"
  | "weak-finger"
  | "left-hand"
  | "right-hand"
  | "confused-pair"
  | "home-row"
  | "top-row"
  | "bottom-row"
  | "numbers-symbols"
  | "hindi-matra"
  | "mixed-weak";

export interface KeyAggStat {
  code: string;
  char: string;
  attempts: number;
  correct: number;
  incorrect: number;
  missed: number;
  extra: number;
  totalResponseMs: number;
  responseCount: number;
  confusedWith: Record<string, number>;
}

export interface AnalyticsSession {
  id: string;
  userId: string;
  timestamp: number;
  language: "en" | "hi";
  layout: string;
  mode: Exclude<PracticeModeFilter, "all">;
  durationSec: number;
  wpm: number;
  accuracy: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  missingChars: number;
  extraChars: number;
  shiftErrors: number;
  spaceErrors: number;
  numberSymbolErrors: number;
  matraErrors: number;
  conjunctErrors: number;
  repeatedErrors: number;
  keyStats: Record<string, KeyAggStat>;
  title?: string;
}

export interface AnalyticsFilters {
  userId?: string;
  dateRange: DateRangePreset;
  customStart?: string;
  customEnd?: string;
  language: AnalyticsLanguage;
  layout: AnalyticsLayout;
  mode: PracticeModeFilter;
}

export const ALL_FINGERS: {
  id: FingerId;
  name: string;
  nameHi: string;
  hand: "left" | "right" | "both";
}[] = [
  { id: "leftPinky", name: "Left Pinky", nameHi: "बाईं छोटी", hand: "left" },
  { id: "leftRing", name: "Left Ring", nameHi: "बाईं अनामिका", hand: "left" },
  { id: "leftMiddle", name: "Left Middle", nameHi: "बाईं मध्यमा", hand: "left" },
  { id: "leftIndex", name: "Left Index", nameHi: "बाईं तर्जनी", hand: "left" },
  { id: "thumb", name: "Thumbs (Spacebar)", nameHi: "अंगूठे (स्पेसबार)", hand: "both" },
  { id: "rightIndex", name: "Right Index", nameHi: "दाईं तर्जनी", hand: "right" },
  { id: "rightMiddle", name: "Right Middle", nameHi: "दाईं मध्यमा", hand: "right" },
  { id: "rightRing", name: "Right Ring", nameHi: "दाईं अनामिका", hand: "right" },
  { id: "rightPinky", name: "Right Pinky", nameHi: "दाईं छोटी", hand: "right" },
];

export const FINGER_LABEL_MAP: Record<FingerId, { en: string; hi: string; hand: "left" | "right" | "both" }> =
  ALL_FINGERS.reduce(
    (acc, f) => {
      acc[f.id] = { en: f.name, hi: f.nameHi, hand: f.hand };
      return acc;
    },
    {} as Record<FingerId, { en: string; hi: string; hand: "left" | "right" | "both" }>
  );

// Standard US ANSI QWERTY physical key -> character & recommended touch-typing finger
export const QWERTY_KEY_MAP: Record<
  string,
  { normal: string; shift: string; finger: FingerId; row: "number" | "top" | "home" | "bottom" | "space" }
> = {
  Backquote: { normal: "`", shift: "~", finger: "leftPinky", row: "number" },
  Digit1: { normal: "1", shift: "!", finger: "leftPinky", row: "number" },
  Digit2: { normal: "2", shift: "@", finger: "leftRing", row: "number" },
  Digit3: { normal: "3", shift: "#", finger: "leftMiddle", row: "number" },
  Digit4: { normal: "4", shift: "$", finger: "leftIndex", row: "number" },
  Digit5: { normal: "5", shift: "%", finger: "leftIndex", row: "number" },
  Digit6: { normal: "6", shift: "^", finger: "rightIndex", row: "number" },
  Digit7: { normal: "7", shift: "&", finger: "rightIndex", row: "number" },
  Digit8: { normal: "8", shift: "*", finger: "rightMiddle", row: "number" },
  Digit9: { normal: "9", shift: "(", finger: "rightRing", row: "number" },
  Digit0: { normal: "0", shift: ")", finger: "rightPinky", row: "number" },
  Minus: { normal: "-", shift: "_", finger: "rightPinky", row: "number" },
  Equal: { normal: "=", shift: "+", finger: "rightPinky", row: "number" },

  KeyQ: { normal: "q", shift: "Q", finger: "leftPinky", row: "top" },
  KeyW: { normal: "w", shift: "W", finger: "leftRing", row: "top" },
  KeyE: { normal: "e", shift: "E", finger: "leftMiddle", row: "top" },
  KeyR: { normal: "r", shift: "R", finger: "leftIndex", row: "top" },
  KeyT: { normal: "t", shift: "T", finger: "leftIndex", row: "top" },
  KeyY: { normal: "y", shift: "Y", finger: "rightIndex", row: "top" },
  KeyU: { normal: "u", shift: "U", finger: "rightIndex", row: "top" },
  KeyI: { normal: "i", shift: "I", finger: "rightMiddle", row: "top" },
  KeyO: { normal: "o", shift: "O", finger: "rightRing", row: "top" },
  KeyP: { normal: "p", shift: "P", finger: "rightPinky", row: "top" },
  BracketLeft: { normal: "[", shift: "{", finger: "rightPinky", row: "top" },
  BracketRight: { normal: "]", shift: "}", finger: "rightPinky", row: "top" },
  Backslash: { normal: "\\", shift: "|", finger: "rightPinky", row: "top" },

  KeyA: { normal: "a", shift: "A", finger: "leftPinky", row: "home" },
  KeyS: { normal: "s", shift: "S", finger: "leftRing", row: "home" },
  KeyD: { normal: "d", shift: "D", finger: "leftMiddle", row: "home" },
  KeyF: { normal: "f", shift: "F", finger: "leftIndex", row: "home" },
  KeyG: { normal: "g", shift: "G", finger: "leftIndex", row: "home" },
  KeyH: { normal: "h", shift: "H", finger: "rightIndex", row: "home" },
  KeyJ: { normal: "j", shift: "J", finger: "rightIndex", row: "home" },
  KeyK: { normal: "k", shift: "K", finger: "rightMiddle", row: "home" },
  KeyL: { normal: "l", shift: "L", finger: "rightRing", row: "home" },
  Semicolon: { normal: ";", shift: ":", finger: "rightPinky", row: "home" },
  Quote: { normal: "'", shift: '"', finger: "rightPinky", row: "home" },

  KeyZ: { normal: "z", shift: "Z", finger: "leftPinky", row: "bottom" },
  KeyX: { normal: "x", shift: "X", finger: "leftRing", row: "bottom" },
  KeyC: { normal: "c", shift: "C", finger: "leftMiddle", row: "bottom" },
  KeyV: { normal: "v", shift: "V", finger: "leftIndex", row: "bottom" },
  KeyB: { normal: "b", shift: "B", finger: "leftIndex", row: "bottom" },
  KeyN: { normal: "n", shift: "N", finger: "rightIndex", row: "bottom" },
  KeyM: { normal: "m", shift: "M", finger: "rightIndex", row: "bottom" },
  Comma: { normal: ",", shift: "<", finger: "rightMiddle", row: "bottom" },
  Period: { normal: ".", shift: ">", finger: "rightRing", row: "bottom" },
  Slash: { normal: "/", shift: "?", finger: "rightPinky", row: "bottom" },

  Space: { normal: " ", shift: " ", finger: "thumb", row: "space" },
};

export interface LayoutKeyDescriptor {
  code: string;
  label: string;
  normal: string;
  shift: string;
  displayNormal: string;
  displayShift: string;
  finger: FingerId;
  row: "number" | "top" | "home" | "bottom" | "space";
}

export function getLayoutKeyMap(layout: AnalyticsLayout): Record<string, LayoutKeyDescriptor> {
  const result: Record<string, LayoutKeyDescriptor> = {};
  if (layout === "qwerty") {
    Object.entries(QWERTY_KEY_MAP).forEach(([code, info]) => {
      result[code] = {
        code,
        label: code === "Space" ? "Space" : info.normal.toUpperCase(),
        normal: info.normal,
        shift: info.shift,
        displayNormal: code === "Space" ? "Space" : info.normal.toUpperCase(),
        displayShift: code === "Space" ? "Space" : info.shift,
        finger: info.finger,
        row: info.row,
      };
    });
    return result;
  }

  const def = getLayoutDefinition(layout);
  Object.entries(QWERTY_KEY_MAP).forEach(([code, qInfo]) => {
    const hiKey = def.mapping[code];
    if (hiKey) {
      result[code] = {
        code,
        label: hiKey.label,
        normal: hiKey.normal,
        shift: hiKey.shift || hiKey.normal,
        displayNormal: hiKey.displayNormal || hiKey.normal,
        displayShift: hiKey.displayShift || hiKey.shift || hiKey.displayNormal || hiKey.normal,
        finger: hiKey.finger || qInfo.finger,
        row: qInfo.row,
      };
    } else {
      result[code] = {
        code,
        label: code === "Space" ? "Space" : qInfo.normal.toUpperCase(),
        normal: qInfo.normal,
        shift: qInfo.shift,
        displayNormal: code === "Space" ? "Space" : qInfo.normal.toUpperCase(),
        displayShift: code === "Space" ? "Space" : qInfo.shift,
        finger: qInfo.finger,
        row: qInfo.row,
      };
    }
  });
  return result;
}

export function findKeyCodeForChar(char: string, layout: AnalyticsLayout): string | null {
  if (!char) return null;
  if (char === " ") return "Space";
  const map = getLayoutKeyMap(layout);
  const lower = char.toLowerCase();
  for (const [code, info] of Object.entries(map)) {
    if (info.normal === char || info.shift === char || info.normal.toLowerCase() === lower) {
      return code;
    }
  }
  return null;
}

export function getAvailableLayouts(language: AnalyticsLanguage): { id: AnalyticsLayout; label: string }[] {
  const qwerty = { id: "qwerty" as AnalyticsLayout, label: "English QWERTY" };
  const hindi = HINDI_LAYOUT_LIST.map((l) => ({ id: l.id as AnalyticsLayout, label: l.shortName }));
  if (language === "en") return [qwerty];
  if (language === "hi") return hindi;
  return [qwerty, ...hindi];
}

const STORAGE_KEY = "tm_typing_analytics_v1";
const HALANT = "\u094D";
const MATRA_SET = new Set(["\u093E", "\u093F", "\u0940", "\u0941", "\u0942", "\u0943", "\u0947", "\u0948", "\u094B", "\u094C", "\u0902", "\u0901", "\u0903", "\u093C"]);

interface StoredAnalytics {
  sessions: AnalyticsSession[];
  seenIds: Record<string, boolean>;
}

function loadStore(): StoredAnalytics {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        seenIds: parsed.seenIds || {},
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { sessions: [], seenIds: {} };
}

function saveStore(store: StoredAnalytics) {
  try {
    // Cap history at 500 sessions to keep storage lean
    if (store.sessions.length > 500) {
      store.sessions = store.sessions.slice(-500);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function recordSessionTelemetry(session: AnalyticsSession): boolean {
  const store = loadStore();
  if (store.seenIds[session.id]) {
    return false; // Prevent duplicate submission
  }
  store.sessions.push(session);
  store.seenIds[session.id] = true;
  saveStore(store);
  return true;
}

/** Build detailed session keyStats from expected vs entered text (and optional response times). */
export function buildKeyStatsFromText(
  expectedText: string,
  enteredText: string,
  layout: AnalyticsLayout,
  responseTimesByIndex?: Record<number, number>
): {
  keyStats: Record<string, KeyAggStat>;
  totalKeystrokes: number;
  correctKeystrokes: number;
  incorrectKeystrokes: number;
  missingChars: number;
  extraChars: number;
  shiftErrors: number;
  spaceErrors: number;
  numberSymbolErrors: number;
  matraErrors: number;
  conjunctErrors: number;
  repeatedErrors: number;
} {
  const keyStats: Record<string, KeyAggStat> = {};
  const layoutMap = getLayoutKeyMap(layout);

  let correctKeystrokes = 0;
  let incorrectKeystrokes = 0;
  let shiftErrors = 0;
  let spaceErrors = 0;
  let numberSymbolErrors = 0;
  let matraErrors = 0;
  let conjunctErrors = 0;
  let repeatedErrors = 0;

  const expChars = Array.from(expectedText);
  const entChars = Array.from(enteredText);
  const minLen = Math.min(expChars.length, entChars.length);
  const missingChars = Math.max(0, expChars.length - entChars.length);
  const extraChars = Math.max(0, entChars.length - expChars.length);

  let prevWasErrorKey = "";

  for (let i = 0; i < minLen; i++) {
    const exp = expChars[i];
    const ent = entChars[i];
    const code = findKeyCodeForChar(exp, layout) || `Char_${exp}`;
    if (!keyStats[code]) {
      keyStats[code] = {
        code,
        char: exp,
        attempts: 0,
        correct: 0,
        incorrect: 0,
        missed: 0,
        extra: 0,
        totalResponseMs: 0,
        responseCount: 0,
        confusedWith: {},
      };
    }

    const stat = keyStats[code];
    stat.attempts += 1;

    const rt = responseTimesByIndex?.[i];
    if (typeof rt === "number" && rt > 10 && rt < 8000) {
      stat.totalResponseMs += rt;
      stat.responseCount += 1;
    }

    if (exp === ent) {
      stat.correct += 1;
      correctKeystrokes += 1;
      prevWasErrorKey = "";
    } else {
      stat.incorrect += 1;
      incorrectKeystrokes += 1;
      stat.confusedWith[ent] = (stat.confusedWith[ent] || 0) + 1;

      if (prevWasErrorKey === code) repeatedErrors += 1;
      prevWasErrorKey = code;

      if (exp === " ") spaceErrors += 1;
      const desc = layoutMap[code];
      if (desc && exp !== desc.normal && exp === desc.shift) shiftErrors += 1;
      if (desc && desc.row === "number") numberSymbolErrors += 1;
      if (MATRA_SET.has(exp)) matraErrors += 1;
      if (exp === HALANT || expChars[i - 1] === HALANT) conjunctErrors += 1;
    }
  }

  // Missing characters
  for (let i = minLen; i < expChars.length; i++) {
    const exp = expChars[i];
    const code = findKeyCodeForChar(exp, layout) || `Char_${exp}`;
    if (!keyStats[code]) {
      keyStats[code] = {
        code,
        char: exp,
        attempts: 0,
        correct: 0,
        incorrect: 0,
        missed: 0,
        extra: 0,
        totalResponseMs: 0,
        responseCount: 0,
        confusedWith: {},
      };
    }
    keyStats[code].missed += 1;
  }

  // Extra characters
  for (let i = minLen; i < entChars.length; i++) {
    const ent = entChars[i];
    const code = findKeyCodeForChar(ent, layout) || `Char_${ent}`;
    if (!keyStats[code]) {
      keyStats[code] = {
        code,
        char: ent,
        attempts: 0,
        correct: 0,
        incorrect: 0,
        missed: 0,
        extra: 0,
        totalResponseMs: 0,
        responseCount: 0,
        confusedWith: {},
      };
    }
    keyStats[code].extra += 1;
  }

  return {
    keyStats,
    totalKeystrokes: correctKeystrokes + incorrectKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes,
    missingChars,
    extraChars,
    shiftErrors,
    spaceErrors,
    numberSymbolErrors,
    matraErrors,
    conjunctErrors,
    repeatedErrors,
  };
}

/** Merge stored telemetry sessions with legacy progressTracker records (no fake data!). */
export function getAllCombinedSessions(userId?: string): AnalyticsSession[] {
  const store = loadStore();
  const byId = new Map<string, AnalyticsSession>();

  for (const s of store.sessions) {
    if (userId && s.userId && s.userId !== userId && s.userId !== "guest") continue;
    byId.set(s.id, s);
  }

  // Bridge legacy records from progressTracker so existing users keep history
  const progress = getProgressData();
  for (const rec of progress.tests) {
    const legacyId = `legacy-${rec.id}`;
    if (byId.has(rec.id) || byId.has(legacyId)) continue;
    const estDuration = rec.timeSpent || rec.duration || 60;
    const estKeystrokes = Math.max(0, Math.round((rec.wpm || 0) * 5 * (estDuration / 60)));
    const estIncorrect = rec.errors ?? Math.round(estKeystrokes * (1 - (rec.accuracy ?? 100) / 100));
    const estCorrect = Math.max(0, estKeystrokes - estIncorrect);
    byId.set(legacyId, {
      id: legacyId,
      userId: userId || "guest",
      timestamp: rec.timestamp,
      language: rec.language === "hi" ? "hi" : "en",
      layout: rec.layout || (rec.language === "hi" ? "inscript" : "qwerty"),
      mode: rec.type || "test",
      durationSec: estDuration,
      wpm: rec.wpm || 0,
      accuracy: rec.accuracy ?? 100,
      totalKeystrokes: estKeystrokes,
      correctKeystrokes: estCorrect,
      incorrectKeystrokes: estIncorrect,
      missingChars: rec.missingEntries || 0,
      extraChars: rec.extraEntries || 0,
      shiftErrors: 0,
      spaceErrors: 0,
      numberSymbolErrors: 0,
      matraErrors: rec.matraErrors || 0,
      conjunctErrors: 0,
      repeatedErrors: 0,
      keyStats: {},
      title: rec.title || rec.testName,
    });
  }

  return Array.from(byId.values()).sort((a, b) => a.timestamp - b.timestamp);
}

function getDateWindow(filters: AnalyticsFilters): { start: number; end: number; prevStart: number; prevEnd: number } {
  const now = Date.now();
  const dayMs = 86400000;
  let start = 0;
  let end = now;

  if (filters.dateRange === "today") {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    start = d.getTime();
  } else if (filters.dateRange === "7d") {
    start = now - 7 * dayMs;
  } else if (filters.dateRange === "30d") {
    start = now - 30 * dayMs;
  } else if (filters.dateRange === "90d") {
    start = now - 90 * dayMs;
  } else if (filters.dateRange === "custom" && filters.customStart) {
    start = new Date(filters.customStart).getTime();
    if (filters.customEnd) {
      const e = new Date(filters.customEnd);
      e.setHours(23, 59, 59, 999);
      end = e.getTime();
    }
  } else {
    start = 0;
  }

  const span = start > 0 ? Math.max(dayMs, end - start) : 0;
  return {
    start,
    end,
    prevStart: start > 0 ? start - span : 0,
    prevEnd: start > 0 ? start - 1 : 0,
  };
}

export interface FingerMetric {
  id: FingerId;
  name: string;
  nameHi: string;
  hand: "left" | "right" | "both";
  assignedKeys: string[];
  attempts: number;
  correct: number;
  errors: number;
  missed: number;
  extra: number;
  errorRate: number;
  accuracy: number;
  avgResponseMs: number;
  usageShare: number;
  trendDelta: number; // negative = error rate improved
}

export interface KeyMetric {
  code: string;
  label: string;
  char: string;
  shiftChar: string;
  finger: FingerId;
  row: "number" | "top" | "home" | "bottom" | "space";
  attempts: number;
  correct: number;
  incorrect: number;
  missed: number;
  extra: number;
  errorRate: number;
  accuracy: number;
  avgResponseMs: number;
  confusedWith: { char: string; count: number }[];
}

export interface TrendPoint {
  bucket: string;
  wpm: number;
  accuracy: number;
  errorRate: number;
  errors: number;
  sessions: number;
  durationMin: number;
  avgResponseMs: number;
  leftErrorRate: number;
  rightErrorRate: number;
}

export interface ComputedAnalytics {
  sessions: AnalyticsSession[];
  hasTelemetry: boolean;
  hasAnyData: boolean;
  summary: {
    avgWpm: number;
    avgAccuracy: number;
    totalKeystrokes: number;
    correctKeystrokes: number;
    incorrectKeystrokes: number;
    errorRate: number;
    totalDurationSec: number;
    totalSessions: number;
    mostProblematicFinger: FingerMetric | null;
    weakestFinger: FingerMetric | null;
    strongestFinger: FingerMetric | null;
    deltas: {
      wpm: number | null;
      accuracy: number | null;
      errorRate: number | null;
      sessions: number | null;
    };
  };
  keyMetrics: Record<string, KeyMetric>;
  fingerMetrics: FingerMetric[];
  handComparison: {
    left: { attempts: number; errors: number; errorRate: number; accuracy: number; share: number };
    right: { attempts: number; errors: number; errorRate: number; accuracy: number; share: number };
    space: { attempts: number; errors: number; errorRate: number; accuracy: number };
  };
  rowMetrics: { row: string; label: string; labelHi: string; attempts: number; errors: number; errorRate: number; accuracy: number }[];
  errorBreakdown: {
    mostMistyped: KeyMetric[];
    slowestKeys: KeyMetric[];
    confusedPairs: { expected: string; entered: string; count: number }[];
    shiftErrors: number;
    spaceErrors: number;
    numberSymbolErrors: number;
    matraErrors: number;
    conjunctErrors: number;
    repeatedErrors: number;
    missingChars: number;
    extraChars: number;
  };
  recommendations: {
    id: string;
    priority: "high" | "medium" | "low";
    title: string;
    titleHi: string;
    reason: string;
    reasonHi: string;
    actionMode: TargetedPracticeMode;
    focusKey?: string;
    focusFinger?: FingerId;
    suggestedMinutes: number;
  }[];
  buildTrends: (grouping: TrendGrouping) => TrendPoint[];
}

function getBucketKey(ts: number, grouping: TrendGrouping): string {
  const d = new Date(ts);
  if (grouping === "month") {
    return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
  }
  if (grouping === "week") {
    const start = new Date(d);
    start.setDate(d.getDate() - d.getDay());
    return `W ${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function computeDashboardAnalytics(filters: AnalyticsFilters): ComputedAnalytics {
  const all = getAllCombinedSessions(filters.userId);
  const { start, end, prevStart, prevEnd } = getDateWindow(filters);

  const matchFilters = (s: AnalyticsSession) => {
    if (filters.language !== "all" && s.language !== filters.language) return false;
    if (filters.mode !== "all" && s.mode !== filters.mode) return false;
    return true;
  };

  const currentSessions = all.filter(
    (s) => matchFilters(s) && s.timestamp >= start && s.timestamp <= end
  );
  const prevSessions =
    prevStart > 0
      ? all.filter((s) => matchFilters(s) && s.timestamp >= prevStart && s.timestamp <= prevEnd)
      : [];

  const layoutMap = getLayoutKeyMap(filters.layout);
  const keyMetrics: Record<string, KeyMetric> = {};

  // Initialize every key on the selected layout
  Object.entries(layoutMap).forEach(([code, info]) => {
    keyMetrics[code] = {
      code,
      label: info.label,
      char: info.displayNormal,
      shiftChar: info.displayShift,
      finger: info.finger,
      row: info.row,
      attempts: 0,
      correct: 0,
      incorrect: 0,
      missed: 0,
      extra: 0,
      errorRate: 0,
      accuracy: 100,
      avgResponseMs: 0,
      confusedWith: [],
    };
  });

  const rtTotals: Record<string, { sum: number; count: number }> = {};
  const confusedMap: Record<string, Record<string, number>> = {};

  let totalKeystrokes = 0;
  let correctKeystrokes = 0;
  let incorrectKeystrokes = 0;
  let totalDurationSec = 0;
  let shiftErrors = 0;
  let spaceErrors = 0;
  let numberSymbolErrors = 0;
  let matraErrors = 0;
  let conjunctErrors = 0;
  let repeatedErrors = 0;
  let missingChars = 0;
  let extraChars = 0;

  let hasTelemetry = false;

  for (const s of currentSessions) {
    totalKeystrokes += s.totalKeystrokes;
    correctKeystrokes += s.correctKeystrokes;
    incorrectKeystrokes += s.incorrectKeystrokes;
    totalDurationSec += s.durationSec;
    shiftErrors += s.shiftErrors || 0;
    spaceErrors += s.spaceErrors || 0;
    numberSymbolErrors += s.numberSymbolErrors || 0;
    matraErrors += s.matraErrors || 0;
    conjunctErrors += s.conjunctErrors || 0;
    repeatedErrors += s.repeatedErrors || 0;
    missingChars += s.missingChars || 0;
    extraChars += s.extraChars || 0;

    if (s.keyStats && Object.keys(s.keyStats).length > 0) {
      hasTelemetry = true;
      Object.values(s.keyStats).forEach((ks) => {
        const targetCode = keyMetrics[ks.code]
          ? ks.code
          : findKeyCodeForChar(ks.char, filters.layout);
        if (!targetCode || !keyMetrics[targetCode]) return;
        const km = keyMetrics[targetCode];
        km.attempts += ks.attempts;
        km.correct += ks.correct;
        km.incorrect += ks.incorrect;
        km.missed += ks.missed;
        km.extra += ks.extra;
        if (ks.responseCount > 0) {
          rtTotals[targetCode] = rtTotals[targetCode] || { sum: 0, count: 0 };
          rtTotals[targetCode].sum += ks.totalResponseMs;
          rtTotals[targetCode].count += ks.responseCount;
        }
        if (ks.confusedWith) {
          confusedMap[targetCode] = confusedMap[targetCode] || {};
          Object.entries(ks.confusedWith).forEach(([ent, cnt]) => {
            confusedMap[targetCode][ent] = (confusedMap[targetCode][ent] || 0) + cnt;
          });
        }
      });
    }
  }

  // Fallback merge legacy missedKeysTracker counts ONLY when filtered telemetry is empty
  if (!hasTelemetry && filters.language !== "hi") {
    const legacyMissed = getMissedKeysData();
    Object.values(legacyMissed.missedKeys).forEach((m) => {
      if (start > 0 && m.lastMissed < start) return;
      const code = findKeyCodeForChar(m.key, filters.layout);
      if (code && keyMetrics[code]) {
        keyMetrics[code].incorrect += m.count;
        keyMetrics[code].attempts += m.count;
        hasTelemetry = true;
      }
    });
  }

  // Finalize per-key derived ratios
  Object.values(keyMetrics).forEach((km) => {
    km.errorRate = km.attempts > 0 ? Math.round((km.incorrect / km.attempts) * 1000) / 10 : 0;
    km.accuracy = km.attempts > 0 ? Math.round((km.correct / km.attempts) * 1000) / 10 : 100;
    const rt = rtTotals[km.code];
    km.avgResponseMs = rt && rt.count > 0 ? Math.round(rt.sum / rt.count) : 0;
    const conf = confusedMap[km.code];
    if (conf) {
      km.confusedWith = Object.entries(conf)
        .map(([char, count]) => ({ char, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    }
  });

  // Finger-wise aggregation (excluding spacebar from left/right finger totals)
  const fingerBuckets: Record<FingerId, FingerMetric> = {} as Record<FingerId, FingerMetric>;
  ALL_FINGERS.forEach((f) => {
    fingerBuckets[f.id] = {
      id: f.id,
      name: f.name,
      nameHi: f.nameHi,
      hand: f.hand,
      assignedKeys: [],
      attempts: 0,
      correct: 0,
      errors: 0,
      missed: 0,
      extra: 0,
      errorRate: 0,
      accuracy: 100,
      avgResponseMs: 0,
      usageShare: 0,
      trendDelta: 0,
    };
  });

  const fingerRt: Record<FingerId, { sum: number; count: number }> = {} as Record<
    FingerId,
    { sum: number; count: number }
  >;

  Object.values(keyMetrics).forEach((km) => {
    const fb = fingerBuckets[km.finger];
    if (!fb) return;
    if (km.code !== "Space") fb.assignedKeys.push(km.char);
    else fb.assignedKeys.push("Space");
    fb.attempts += km.attempts;
    fb.correct += km.correct;
    fb.errors += km.incorrect;
    fb.missed += km.missed;
    fb.extra += km.extra;
    const rt = rtTotals[km.code];
    if (rt && rt.count > 0) {
      fingerRt[km.finger] = fingerRt[km.finger] || { sum: 0, count: 0 };
      fingerRt[km.finger].sum += rt.sum;
      fingerRt[km.finger].count += rt.count;
    }
  });

  const totalFingerAttempts = Object.values(fingerBuckets).reduce((a, b) => a + b.attempts, 0);

  const fingerMetrics = ALL_FINGERS.map((f) => {
    const fb = fingerBuckets[f.id];
    fb.errorRate = fb.attempts > 0 ? Math.round((fb.errors / fb.attempts) * 1000) / 10 : 0;
    fb.accuracy = fb.attempts > 0 ? Math.round((fb.correct / fb.attempts) * 1000) / 10 : 100;
    fb.usageShare =
      totalFingerAttempts > 0 ? Math.round((fb.attempts / totalFingerAttempts) * 1000) / 10 : 0;
    const rt = fingerRt[f.id];
    fb.avgResponseMs = rt && rt.count > 0 ? Math.round(rt.sum / rt.count) : 0;
    return fb;
  });

  // Left vs Right hand (spacebar separate)
  const leftFingers = fingerMetrics.filter((f) => f.hand === "left");
  const rightFingers = fingerMetrics.filter((f) => f.hand === "right");
  const spaceFinger = fingerBuckets.thumb;

  const leftAttempts = leftFingers.reduce((a, f) => a + f.attempts, 0);
  const leftErrors = leftFingers.reduce((a, f) => a + f.errors, 0);
  const rightAttempts = rightFingers.reduce((a, f) => a + f.attempts, 0);
  const rightErrors = rightFingers.reduce((a, f) => a + f.errors, 0);
  const handsTotal = leftAttempts + rightAttempts;

  const handComparison = {
    left: {
      attempts: leftAttempts,
      errors: leftErrors,
      errorRate: leftAttempts > 0 ? Math.round((leftErrors / leftAttempts) * 1000) / 10 : 0,
      accuracy:
        leftAttempts > 0 ? Math.round(((leftAttempts - leftErrors) / leftAttempts) * 1000) / 10 : 100,
      share: handsTotal > 0 ? Math.round((leftAttempts / handsTotal) * 100) : 0,
    },
    right: {
      attempts: rightAttempts,
      errors: rightErrors,
      errorRate: rightAttempts > 0 ? Math.round((rightErrors / rightAttempts) * 1000) / 10 : 0,
      accuracy:
        rightAttempts > 0
          ? Math.round(((rightAttempts - rightErrors) / rightAttempts) * 1000) / 10
          : 100,
      share: handsTotal > 0 ? Math.round((rightAttempts / handsTotal) * 100) : 0,
    },
    space: {
      attempts: spaceFinger.attempts,
      errors: spaceFinger.errors,
      errorRate: spaceFinger.errorRate,
      accuracy: spaceFinger.accuracy,
    },
  };

  // Row metrics
  const rowDefs: { row: "number" | "top" | "home" | "bottom" | "space"; label: string; labelHi: string }[] = [
    { row: "number", label: "Number Row", labelHi: "नंबर रो" },
    { row: "top", label: "Top Row", labelHi: "टॉप रो" },
    { row: "home", label: "Home Row", labelHi: "होम रो" },
    { row: "bottom", label: "Bottom Row", labelHi: "बॉटम रो" },
    { row: "space", label: "Spacebar", labelHi: "स्पेसबार" },
  ];
  const rowMetrics = rowDefs.map((rd) => {
    const keys = Object.values(keyMetrics).filter((k) => k.row === rd.row);
    const attempts = keys.reduce((a, k) => a + k.attempts, 0);
    const errors = keys.reduce((a, k) => a + k.incorrect, 0);
    return {
      row: rd.row,
      label: rd.label,
      labelHi: rd.labelHi,
      attempts,
      errors,
      errorRate: attempts > 0 ? Math.round((errors / attempts) * 1000) / 10 : 0,
      accuracy: attempts > 0 ? Math.round(((attempts - errors) / attempts) * 1000) / 10 : 100,
    };
  });

  // Summary metrics + previous period deltas
  const avgWpm =
    currentSessions.length > 0
      ? Math.round(currentSessions.reduce((a, s) => a + s.wpm, 0) / currentSessions.length)
      : 0;
  const avgAccuracy =
    currentSessions.length > 0
      ? Math.round((currentSessions.reduce((a, s) => a + s.accuracy, 0) / currentSessions.length) * 10) /
        10
      : 0;
  const errorRate =
    totalKeystrokes > 0 ? Math.round((incorrectKeystrokes / totalKeystrokes) * 1000) / 10 : 0;

  const prevAvgWpm =
    prevSessions.length > 0
      ? Math.round(prevSessions.reduce((a, s) => a + s.wpm, 0) / prevSessions.length)
      : null;
  const prevAvgAcc =
    prevSessions.length > 0
      ? Math.round((prevSessions.reduce((a, s) => a + s.accuracy, 0) / prevSessions.length) * 10) / 10
      : null;
  const prevErrRate =
    prevSessions.length > 0
      ? (() => {
          const pk = prevSessions.reduce((a, s) => a + s.totalKeystrokes, 0);
          const pe = prevSessions.reduce((a, s) => a + s.incorrectKeystrokes, 0);
          return pk > 0 ? Math.round((pe / pk) * 1000) / 10 : null;
        })()
      : null;

  const activeFingers = fingerMetrics.filter((f) => f.attempts > 0 && f.id !== "thumb");
  const weakestFinger =
    activeFingers.length > 0
      ? [...activeFingers].sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors)[0]
      : null;
  const strongestFinger =
    activeFingers.length > 0
      ? [...activeFingers].sort((a, b) => a.errorRate - b.errorRate || b.attempts - a.attempts)[0]
      : null;

  // Confused pairs
  const confusedPairs: { expected: string; entered: string; count: number }[] = [];
  Object.values(keyMetrics).forEach((km) => {
    km.confusedWith.forEach((cw) => {
      confusedPairs.push({ expected: km.char, entered: cw.char, count: cw.count });
    });
  });
  confusedPairs.sort((a, b) => b.count - a.count);

  const mostMistyped = Object.values(keyMetrics)
    .filter((k) => k.incorrect > 0)
    .sort((a, b) => b.errorRate - a.errorRate || b.incorrect - a.incorrect)
    .slice(0, 12);

  const slowestKeys = Object.values(keyMetrics)
    .filter((k) => k.avgResponseMs > 0)
    .sort((a, b) => b.avgResponseMs - a.avgResponseMs)
    .slice(0, 10);

  // Rule-based recommendations (100% derived from real data!)
  const recommendations: ComputedAnalytics["recommendations"] = [];
  if (mostMistyped.length > 0) {
    const topKeys = mostMistyped.slice(0, 3).map((k) => `"${k.char}"`).join(", ");
    recommendations.push({
      id: "rec-weak-keys",
      priority: "high",
      title: `Practice your highest-error keys: ${topKeys}`,
      titleHi: `अपनी सबसे अधिक गलती वाली कुंजियों (${topKeys}) का अतिरिक्त अभ्यास करें।`,
      reason: `${mostMistyped[0].char} has a ${mostMistyped[0].errorRate}% error rate across ${mostMistyped[0].attempts} attempts.`,
      reasonHi: `"${mostMistyped[0].char}" पर ${mostMistyped[0].attempts} प्रयासों में ${mostMistyped[0].errorRate}% गलती दर है।`,
      actionMode: "mixed-weak",
      focusKey: mostMistyped[0].code,
      suggestedMinutes: 5,
    });
  }
  if (weakestFinger && weakestFinger.errorRate > 0) {
    recommendations.push({
      id: "rec-weak-finger",
      priority: "high",
      title: `Strengthen ${weakestFinger.name}`,
      titleHi: `${weakestFinger.nameHi} उंगली को मजबूत करें।`,
      reason: `${weakestFinger.errorRate}% estimated error rate (${weakestFinger.errors} errors).`,
      reasonHi: `अनुमानित गलती दर ${weakestFinger.errorRate}% (${weakestFinger.errors} गलतियाँ)।`,
      actionMode: "weak-finger",
      focusFinger: weakestFinger.id,
      suggestedMinutes: 5,
    });
  }
  if (confusedPairs.length > 0) {
    const cp = confusedPairs[0];
    recommendations.push({
      id: "rec-confused",
      priority: "medium",
      title: `Resolve confusion between "${cp.expected}" and "${cp.entered}"`,
      titleHi: `"${cp.expected}" और "${cp.entered}" के बीच के भ्रम को दूर करें।`,
      reason: `Substituted ${cp.count} times during recent typing.`,
      reasonHi: `हाल के अभ्यास में ${cp.count} बार गलत दबाई गई।`,
      actionMode: "confused-pair",
      suggestedMinutes: 2,
    });
  }
  if (matraErrors > 0) {
    recommendations.push({
      id: "rec-matra",
      priority: "medium",
      title: "Focus on Hindi Matra placement",
      titleHi: "हिंदी मात्रा संयोजन का विशेष अभ्यास करें।",
      reason: `${matraErrors} matra-related errors detected.`,
      reasonHi: `${matraErrors} मात्रा-संबंधी त्रुटियाँ मिली हैं।`,
      actionMode: "hindi-matra",
      suggestedMinutes: 5,
    });
  }
  if (currentSessions.length > 0 && avgAccuracy < 95) {
    recommendations.push({
      id: "rec-accuracy",
      priority: "medium",
      title: "Slow down slightly to lift accuracy above 95%",
      titleHi: "सटीकता 95% से ऊपर ले जाने के लिए थोड़ी धीमी व स्थिर गति से टाइप करें।",
      reason: `Current average accuracy is ${avgAccuracy}%.`,
      reasonHi: `आपकी वर्तमान औसत सटीकता ${avgAccuracy}% है।`,
      actionMode: "home-row",
      suggestedMinutes: 5,
    });
  }
  if (currentSessions.length > 0 && totalDurationSec < 900) {
    recommendations.push({
      id: "rec-duration",
      priority: "low",
      title: "Aim for at least 15–20 minutes of daily practice",
      titleHi: "रोजाना कम से कम 15–20 मिनट टाइपिंग अभ्यास का लक्ष्य रखें।",
      reason: `You practiced ${Math.round(totalDurationSec / 60)} min in the selected range.`,
      reasonHi: `चुनी गई अवधि में आपने ${Math.round(totalDurationSec / 60)} मिनट अभ्यास किया।`,
      actionMode: "home-row",
      suggestedMinutes: 10,
    });
  }

  const buildTrends = (grouping: TrendGrouping): TrendPoint[] => {
    const map = new Map<
      string,
      {
        wpmSum: number;
        accSum: number;
        count: number;
        errors: number;
        keystrokes: number;
        durSec: number;
        rtSum: number;
        rtCount: number;
        leftErr: number;
        leftAtt: number;
        rightErr: number;
        rightAtt: number;
      }
    >();

    for (const s of currentSessions) {
      const bucket = getBucketKey(s.timestamp, grouping);
      const b = map.get(bucket) || {
        wpmSum: 0,
        accSum: 0,
        count: 0,
        errors: 0,
        keystrokes: 0,
        durSec: 0,
        rtSum: 0,
        rtCount: 0,
        leftErr: 0,
        leftAtt: 0,
        rightErr: 0,
        rightAtt: 0,
      };
      b.wpmSum += s.wpm;
      b.accSum += s.accuracy;
      b.count += 1;
      b.errors += s.incorrectKeystrokes;
      b.keystrokes += s.totalKeystrokes;
      b.durSec += s.durationSec;

      Object.values(s.keyStats || {}).forEach((ks) => {
        b.rtSum += ks.totalResponseMs;
        b.rtCount += ks.responseCount;
        const km = layoutMap[ks.code];
        if (!km) return;
        const hand = FINGER_LABEL_MAP[km.finger]?.hand;
        if (hand === "left") {
          b.leftAtt += ks.attempts;
          b.leftErr += ks.incorrect;
        } else if (hand === "right") {
          b.rightAtt += ks.attempts;
          b.rightErr += ks.incorrect;
        }
      });

      map.set(bucket, b);
    }

    return Array.from(map.entries()).map(([bucket, b]) => ({
      bucket,
      wpm: b.count > 0 ? Math.round(b.wpmSum / b.count) : 0,
      accuracy: b.count > 0 ? Math.round((b.accSum / b.count) * 10) / 10 : 0,
      errorRate: b.keystrokes > 0 ? Math.round((b.errors / b.keystrokes) * 1000) / 10 : 0,
      errors: b.errors,
      sessions: b.count,
      durationMin: Math.round(b.durSec / 60),
      avgResponseMs: b.rtCount > 0 ? Math.round(b.rtSum / b.rtCount) : 0,
      leftErrorRate: b.leftAtt > 0 ? Math.round((b.leftErr / b.leftAtt) * 1000) / 10 : 0,
      rightErrorRate: b.rightAtt > 0 ? Math.round((b.rightErr / b.rightAtt) * 1000) / 10 : 0,
    }));
  };

  return {
    sessions: currentSessions,
    hasTelemetry,
    hasAnyData: currentSessions.length > 0 || hasTelemetry,
    summary: {
      avgWpm,
      avgAccuracy,
      totalKeystrokes,
      correctKeystrokes,
      incorrectKeystrokes,
      errorRate,
      totalDurationSec,
      totalSessions: currentSessions.length,
      mostProblematicFinger: weakestFinger,
      weakestFinger,
      strongestFinger,
      deltas: {
        wpm: prevAvgWpm !== null && prevAvgWpm > 0 ? Math.round(((avgWpm - prevAvgWpm) / prevAvgWpm) * 100) : null,
        accuracy: prevAvgAcc !== null ? Math.round((avgAccuracy - prevAvgAcc) * 10) / 10 : null,
        errorRate: prevErrRate !== null ? Math.round((errorRate - prevErrRate) * 10) / 10 : null,
        sessions:
          prevSessions.length > 0
            ? Math.round(((currentSessions.length - prevSessions.length) / prevSessions.length) * 100)
            : null,
      },
    },
    keyMetrics,
    fingerMetrics,
    handComparison,
    rowMetrics,
    errorBreakdown: {
      mostMistyped,
      slowestKeys,
      confusedPairs: confusedPairs.slice(0, 12),
      shiftErrors,
      spaceErrors,
      numberSymbolErrors,
      matraErrors,
      conjunctErrors,
      repeatedErrors,
      missingChars,
      extraChars,
    },
    recommendations,
    buildTrends,
  };
}

/** Generate meaningful language-appropriate targeted practice exercises. */
export function generateTargetedPracticeText(opts: {
  mode: TargetedPracticeMode;
  language: "en" | "hi";
  difficulty: "beginner" | "intermediate" | "advanced";
  practiceType: "characters" | "words" | "sentences" | "paragraphs";
  targetChars?: string[];
  lengthWords?: number;
}): string {
  const { mode, language, difficulty, practiceType } = opts;
  const targets = opts.targetChars?.filter(Boolean) || [];
  const wordCount = opts.lengthWords || (difficulty === "beginner" ? 20 : difficulty === "intermediate" ? 35 : 55);

  if (language === "hi") {
    const hiPools: Record<string, string[]> = {
      matra: ["का", "कि", "की", "कु", "कू", "के", "कै", "को", "कौ", "कृ", "किताब", "किसान", "दीपक", "सूरज", "कैसे", "कोमल", "गौरव", "दृष्टिकोण", "परिस्थितियाँ"],
      home: ["कल", "पल", "चल", "नल", "जल", "फल", "हल", "रक", "तक", "पक", "कपट", "तपस", "चपल"],
      top: ["अब", "वह", "गद", "हद", "जग", "बद", "जगत", "बहन", "हवा", "गगन"],
      bottom: ["मन", "वन", "तन", "सन", "लव", "नयन", "मसल", "समतल", "वनमन"],
      numbers: ["१२३", "४५६", "७८९", "०", "२०२६", "१४/०२/२०२६", "५००।", "१००%"],
      default: ["भारत", "शिक्षा", "प्रगति", "संस्कृति", "विज्ञान", "परीक्षा", "स्वतंत्रता", "कार्यक्रम", "प्रशासन", "विद्यार्थी", "अभ्यास", "सफलता", "कंप्यूटर", "अधिसूचना"],
    };

    if (practiceType === "characters" && targets.length > 0) {
      const seq: string[] = [];
      for (let i = 0; i < wordCount; i++) {
        const ch = targets[i % targets.length];
        seq.push(ch.repeat(difficulty === "beginner" ? 2 : 1));
      }
      return seq.join(" ");
    }

    if (practiceType === "sentences" || practiceType === "paragraphs") {
      const sents = [
        "नियमित अभ्यास से हिंदी टाइपिंग की गति और सटीकता दोनों बढ़ती हैं।",
        "परीक्षा में सफलता के लिए प्रत्येक मात्रा और हलंत का सही क्रम आवश्यक है।",
        "डिजिटल युग में कंप्यूटर कौशल हर विद्यार्थी के लिए महत्वपूर्ण बन गया है।",
        "सही उंगली विन्यास से बिना कीबोर्ड देखे तेज़ी से टाइप किया जा सकता है।",
      ];
      return sents.slice(0, practiceType === "sentences" ? 2 : 4).join(" ");
    }

    const basePool =
      mode === "hindi-matra"
        ? hiPools.matra
        : mode === "home-row"
          ? hiPools.home
          : mode === "top-row"
            ? hiPools.top
            : mode === "bottom-row"
              ? hiPools.bottom
              : mode === "numbers-symbols"
                ? hiPools.numbers
                : hiPools.default;

    const words: string[] = [];
    for (let i = 0; i < wordCount; i++) {
      words.push(basePool[i % basePool.length]);
    }
    return words.join(" ");
  }

  // English targeted generation
  const enWords = [
    "apple", "balance", "capture", "digital", "energy", "focus", "growth", "handle",
    "improve", "journey", "keyboard", "letter", "master", "number", "office", "practice",
    "quality", "rhythm", "smooth", "target", "update", "victory", "window", "yellow", "zigzag",
    "accuracy", "building", "computer", "decision", "exercise", "function", "hardware",
    "keyboard", "learning", "movement", "operator", "platform", "question", "response",
    "strength", "training", "umbrella", "variable", "workflow", "progress", "challenge",
  ];

  if (practiceType === "characters" && targets.length > 0) {
    const seq: string[] = [];
    for (let i = 0; i < wordCount; i++) {
      const ch = targets[i % targets.length];
      seq.push(difficulty === "beginner" ? `${ch}${ch}${ch}` : `${ch}${targets[(i + 1) % targets.length]}`);
    }
    return seq.join(" ");
  }

  if (practiceType === "sentences" || practiceType === "paragraphs") {
    const sents = [
      "Consistent daily practice builds strong finger memory and reliable typing accuracy.",
      "Focus on hitting every key cleanly before increasing your speed above your comfort zone.",
      "Keep your wrists relaxed and return each finger gently to the home row position.",
      "Tracking your weak keys helps you improve faster than repeating random text.",
    ];
    return sents.slice(0, practiceType === "sentences" ? 2 : 4).join(" ");
  }

  if (mode === "numbers-symbols") {
    const nums = ["123", "456", "789", "0", "2026", "45%", "#12", "(90)", "3.14", "10-20", "$50", "@home"];
    return Array.from({ length: wordCount }, (_, i) => nums[i % nums.length]).join(" ");
  }

  if (targets.length > 0) {
    const matched = enWords.filter((w) => targets.some((t) => w.includes(t.toLowerCase())));
    const pool = matched.length >= 4 ? matched : enWords;
    return Array.from({ length: wordCount }, (_, i) => pool[i % pool.length]).join(" ");
  }

  return Array.from({ length: wordCount }, (_, i) => enWords[i % enWords.length]).join(" ");
}

export function formatDurationHMS(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

export function exportAnalyticsCSV(analytics: ComputedAnalytics, filters: AnalyticsFilters) {
  const rows: string[][] = [
    ["Typing Master — Finger Heatmap Report"],
    ["Date Range", filters.dateRange],
    ["Language", filters.language],
    ["Layout", filters.layout],
    ["Practice Mode", filters.mode],
    [],
    ["Overall Summary"],
    ["Metric", "Value"],
    ["Average WPM", String(analytics.summary.avgWpm)],
    ["Average Accuracy (%)", String(analytics.summary.avgAccuracy)],
    ["Total Keystrokes", String(analytics.summary.totalKeystrokes)],
    ["Correct Keystrokes", String(analytics.summary.correctKeystrokes)],
    ["Incorrect Keystrokes", String(analytics.summary.incorrectKeystrokes)],
    ["Error Rate (%)", String(analytics.summary.errorRate)],
    ["Total Practice Time", formatDurationHMS(analytics.summary.totalDurationSec)],
    ["Completed Sessions", String(analytics.summary.totalSessions)],
    [],
    ["Finger-wise Statistics (Estimated from touch-typing assignments)"],
    ["Finger", "Hand", "Attempts", "Errors", "Error Rate (%)", "Accuracy (%)", "Avg Response (ms)", "Usage Share (%)"],
    ...analytics.fingerMetrics.map((f) => [
      f.name,
      f.hand,
      String(f.attempts),
      String(f.errors),
      String(f.errorRate),
      String(f.accuracy),
      String(f.avgResponseMs),
      String(f.usageShare),
    ]),
    [],
    ["Key-wise Statistics"],
    ["Key", "Char", "Finger", "Attempts", "Correct", "Incorrect", "Error Rate (%)", "Accuracy (%)", "Avg Response (ms)"],
    ...Object.values(analytics.keyMetrics)
      .filter((k) => k.attempts > 0)
      .map((k) => [
        k.code,
        k.char,
        k.finger,
        String(k.attempts),
        String(k.correct),
        String(k.incorrect),
        String(k.errorRate),
        String(k.accuracy),
        String(k.avgResponseMs),
      ]),
  ];

  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `typing-master-finger-heatmap-${filters.dateRange}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAnalyticsPDF(analytics: ComputedAnalytics, filters: AnalyticsFilters) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text("Typing Master — Finger Heatmap Report", 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(
    `Range: ${filters.dateRange}  |  Language: ${filters.language}  |  Layout: ${filters.layout}  |  Mode: ${filters.mode}`,
    14,
    26
  );

  doc.setTextColor(20);
  doc.setFontSize(12);
  doc.text("Overall Performance", 14, 38);
  doc.setFontSize(10);
  const summaryLines = [
    `Average WPM: ${analytics.summary.avgWpm}`,
    `Average Accuracy: ${analytics.summary.avgAccuracy}%`,
    `Total Keystrokes: ${analytics.summary.totalKeystrokes} (Correct: ${analytics.summary.correctKeystrokes}, Errors: ${analytics.summary.incorrectKeystrokes})`,
    `Error Rate: ${analytics.summary.errorRate}%`,
    `Total Practice Duration: ${formatDurationHMS(analytics.summary.totalDurationSec)}`,
    `Completed Sessions: ${analytics.summary.totalSessions}`,
  ];
  summaryLines.forEach((line, i) => doc.text(line, 14, 46 + i * 6));

  doc.setFontSize(12);
  doc.text("Finger Performance (Estimated)", 14, 90);
  doc.setFontSize(9);
  let y = 98;
  doc.text("Finger", 14, y);
  doc.text("Attempts", 70, y);
  doc.text("Errors", 98, y);
  doc.text("Err %", 122, y);
  doc.text("Acc %", 144, y);
  doc.text("Share %", 168, y);
  y += 6;
  analytics.fingerMetrics.forEach((f) => {
    doc.text(f.name, 14, y);
    doc.text(String(f.attempts), 70, y);
    doc.text(String(f.errors), 98, y);
    doc.text(`${f.errorRate}%`, 122, y);
    doc.text(`${f.accuracy}%`, 144, y);
    doc.text(`${f.usageShare}%`, 168, y);
    y += 6;
  });

  if (analytics.recommendations.length > 0) {
    y += 6;
    doc.setFontSize(12);
    doc.text("Recommendations", 14, y);
    y += 7;
    doc.setFontSize(9);
    analytics.recommendations.slice(0, 5).forEach((rec) => {
      doc.text(`• ${rec.title}`, 14, y);
      y += 6;
    });
  }

  doc.save(`typing-master-finger-heatmap-${filters.dateRange}.pdf`);
}

export { KEYBOARD_ROWS_CODES };
