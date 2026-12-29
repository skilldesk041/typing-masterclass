import React from "react";
import { FingerId } from "@/lib/hindi";
import {
  FINGER_LABEL_MAP,
  HeatmapMetricMode,
  KEYBOARD_ROWS_CODES,
  KeyMetric,
} from "@/lib/typingAnalytics";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Play } from "lucide-react";

interface KeyboardHeatmapGridProps {
  keyMetrics: Record<string, KeyMetric>;
  metricMode: HeatmapMetricMode;
  onMetricModeChange: (mode: HeatmapMetricMode) => void;
  showShift: boolean;
  onToggleShift: (shift: boolean) => void;
  selectedFinger: FingerId | null;
  selectedKeyCode: string | null;
  onSelectKey: (code: string | null) => void;
  onPracticeKey: (key: KeyMetric) => void;
  isHindi: boolean;
  fontFamily?: string;
}

const HEATMAP_MODES: { id: HeatmapMetricMode; en: string; hi: string }[] = [
  { id: "errorRate", en: "Error Rate", hi: "गलती दर" },
  { id: "errorCount", en: "Error Count", hi: "गलतियाँ" },
  { id: "usage", en: "Key Usage", hi: "उपयोग" },
  { id: "accuracy", en: "Accuracy", hi: "सटीकता" },
  { id: "responseTime", en: "Response Time", hi: "प्रतिक्रिया समय" },
  { id: "missed", en: "Missed Keys", hi: "छूटी कुंजियाँ" },
  { id: "extra", en: "Extra Keys", hi: "अतिरिक्त कुंजियाँ" },
];

function getKeyColorClass(metric: KeyMetric | undefined, mode: HeatmapMetricMode, maxUsage: number): string {
  if (!metric || metric.attempts === 0) {
    return "bg-muted/60 text-muted-foreground border-border/70";
  }

  if (mode === "usage") {
    const ratio = maxUsage > 0 ? metric.attempts / maxUsage : 0;
    if (ratio >= 0.7) return "bg-blue-600 text-white border-blue-700";
    if (ratio >= 0.4) return "bg-blue-500 text-white border-blue-600";
    if (ratio >= 0.15) return "bg-sky-200 text-sky-950 border-sky-300 dark:bg-sky-500/35 dark:text-sky-100";
    return "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200";
  }

  if (mode === "accuracy") {
    if (metric.accuracy >= 96) return "bg-emerald-500 text-white border-emerald-600";
    if (metric.accuracy >= 90) return "bg-yellow-400 text-slate-950 border-yellow-500";
    if (metric.accuracy >= 80) return "bg-orange-500 text-white border-orange-600";
    return "bg-red-500 text-white border-red-600";
  }

  if (mode === "responseTime") {
    if (metric.avgResponseMs === 0) return "bg-muted/60 text-muted-foreground border-border/70";
    if (metric.avgResponseMs <= 220) return "bg-emerald-500 text-white border-emerald-600";
    if (metric.avgResponseMs <= 380) return "bg-yellow-400 text-slate-950 border-yellow-500";
    if (metric.avgResponseMs <= 600) return "bg-orange-500 text-white border-orange-600";
    return "bg-red-500 text-white border-red-600";
  }

  if (mode === "errorCount") {
    if (metric.incorrect === 0) return "bg-emerald-500/90 text-white border-emerald-600";
    if (metric.incorrect <= 2) return "bg-yellow-400 text-slate-950 border-yellow-500";
    if (metric.incorrect <= 6) return "bg-orange-500 text-white border-orange-600";
    return "bg-red-500 text-white border-red-600";
  }

  if (mode === "missed") {
    if (metric.missed === 0) return "bg-emerald-500/80 text-white border-emerald-600";
    if (metric.missed <= 2) return "bg-yellow-400 text-slate-950 border-yellow-500";
    return "bg-red-500 text-white border-red-600";
  }

  if (mode === "extra") {
    if (metric.extra === 0) return "bg-emerald-500/80 text-white border-emerald-600";
    if (metric.extra <= 2) return "bg-yellow-400 text-slate-950 border-yellow-500";
    return "bg-red-500 text-white border-red-600";
  }

  // Default: errorRate
  if (metric.errorRate >= 15) return "bg-red-500 text-white border-red-600";
  if (metric.errorRate >= 8) return "bg-orange-500 text-white border-orange-600";
  if (metric.errorRate >= 4) return "bg-yellow-400 text-slate-950 border-yellow-500";
  return "bg-emerald-500/90 text-white border-emerald-600";
}

function getKeyBadgeText(metric: KeyMetric | undefined, mode: HeatmapMetricMode): string | null {
  if (!metric || metric.attempts === 0) return null;
  if (mode === "errorRate") return metric.errorRate > 0 ? `${Math.round(metric.errorRate)}%` : null;
  if (mode === "errorCount") return metric.incorrect > 0 ? `${metric.incorrect}` : null;
  if (mode === "usage") return `${metric.attempts}`;
  if (mode === "accuracy") return `${Math.round(metric.accuracy)}%`;
  if (mode === "responseTime") return metric.avgResponseMs > 0 ? `${metric.avgResponseMs}ms` : null;
  if (mode === "missed") return metric.missed > 0 ? `${metric.missed}` : null;
  if (mode === "extra") return metric.extra > 0 ? `${metric.extra}` : null;
  return null;
}

const KeyboardHeatmapGrid: React.FC<KeyboardHeatmapGridProps> = ({
  keyMetrics,
  metricMode,
  onMetricModeChange,
  showShift,
  onToggleShift,
  selectedFinger,
  selectedKeyCode,
  onSelectKey,
  onPracticeKey,
  isHindi,
  fontFamily,
}) => {
  const maxUsage = Math.max(...Object.values(keyMetrics).map((k) => k.attempts), 1);
  const activeKey = selectedKeyCode ? keyMetrics[selectedKeyCode] : null;

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Mode Pills + Shift Layer Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {HEATMAP_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onMetricModeChange(m.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                metricMode === m.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {isHindi ? m.hi : m.en}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg self-start shrink-0">
          <button
            type="button"
            onClick={() => onToggleShift(false)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              !showShift ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            {isHindi ? "सामान्य" : "Normal"}
          </button>
          <button
            type="button"
            onClick={() => onToggleShift(true)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              showShift ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            Shift
          </button>
        </div>
      </div>

      {/* Scrollable Virtual Keyboard Container */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[680px] space-y-1.5 select-none">
          {KEYBOARD_ROWS_CODES.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1.5 items-stretch">
              {row.map((cell) => {
                const metric = keyMetrics[cell.code];
                const isSpecial = cell.isSpecial && cell.code !== "Space";
                const isFingerMatch =
                  selectedFinger !== null &&
                  ((metric && metric.finger === selectedFinger) || cell.finger === selectedFinger);
                const isSelected = selectedKeyCode === cell.code;
                const displayChar = metric
                  ? showShift
                    ? metric.shiftChar
                    : metric.char
                  : cell.label || cell.code;
                const badgeText = !isSpecial ? getKeyBadgeText(metric, metricMode) : null;

                return (
                  <button
                    key={cell.code}
                    type="button"
                    disabled={isSpecial}
                    onClick={() => !isSpecial && onSelectKey(isSelected ? null : cell.code)}
                    className={`relative h-12 rounded-lg border flex flex-col items-center justify-center transition-all ${
                      cell.width || "flex-1 min-w-[38px]"
                    } ${
                      isSpecial
                        ? "bg-muted/40 text-muted-foreground border-border/60 text-[11px] font-medium cursor-default"
                        : `${getKeyColorClass(metric, metricMode, maxUsage)} cursor-pointer hover:scale-[1.03] active:scale-[0.98]`
                    } ${
                      isFingerMatch ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""
                    } ${isSelected ? "ring-2 ring-foreground ring-offset-1 ring-offset-background" : ""} ${
                      selectedFinger && !isFingerMatch && !isSpecial ? "opacity-45" : ""
                    }`}
                  >
                    <span
                      className={isSpecial ? "text-[11px]" : "text-sm sm:text-[15px] font-bold leading-none"}
                      style={!isSpecial ? { fontFamily } : undefined}
                    >
                      {cell.code === "Space" ? (isHindi ? "स्पेसबार" : "Space") : displayChar}
                    </span>
                    {badgeText && (
                      <span className="text-[9px] font-semibold opacity-90 leading-none mt-1">
                        {badgeText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            {isHindi ? "अच्छा (<4%)" : "Good (<4%)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-yellow-400" />
            {isHindi ? "सुधार जरूरी (4–8%)" : "Needs work (4–8%)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
            {isHindi ? "कठिन (8–15%)" : "Difficult (8–15%)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
            {isHindi ? "उच्च गलती (>15%)" : "High error (>15%)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-muted border border-border" />
            {isHindi ? "अपर्याप्त डेटा" : "No data"}
          </span>
        </div>
        <span>{isHindi ? "विवरण देखने के लिए किसी भी कुंजी पर क्लिक करें" : "Click any key for details"}</span>
      </div>

      {/* Selected Key Details Panel */}
      {activeKey && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-3 animate-fade-in">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 rounded-xl bg-card border-2 border-primary flex items-center justify-center text-xl font-bold text-foreground shadow-sm"
                style={{ fontFamily }}
              >
                {activeKey.code === "Space" ? "␣" : showShift ? activeKey.shiftChar : activeKey.char}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-foreground">
                    {isHindi ? "कुंजी:" : "Key:"} {activeKey.label}
                  </h4>
                  <Badge variant="outline" className="text-[10px]">
                    {isHindi
                      ? FINGER_LABEL_MAP[activeKey.finger]?.hi
                      : FINGER_LABEL_MAP[activeKey.finger]?.en}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isHindi ? "सामान्य:" : "Normal:"} <strong style={{ fontFamily }}>{activeKey.char}</strong>
                  {" · "}Shift: <strong style={{ fontFamily }}>{activeKey.shiftChar}</strong>
                  {" · "}
                  {isHindi ? "पंक्ति:" : "Row:"} {activeKey.row}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => onPracticeKey(activeKey)} className="gap-1.5">
                <Play className="h-3.5 w-3.5" />
                {isHindi ? "इस कुंजी का अभ्यास" : "Practice This Key"}
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onSelectKey(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
            <div className="bg-card rounded-lg border p-2">
              <p className="text-[11px] text-muted-foreground">{isHindi ? "कुल प्रयास" : "Attempts"}</p>
              <p className="text-lg font-bold text-foreground">{activeKey.attempts}</p>
            </div>
            <div className="bg-card rounded-lg border p-2">
              <p className="text-[11px] text-muted-foreground">{isHindi ? "सही" : "Correct"}</p>
              <p className="text-lg font-bold text-emerald-600">{activeKey.correct}</p>
            </div>
            <div className="bg-card rounded-lg border p-2">
              <p className="text-[11px] text-muted-foreground">{isHindi ? "गलत" : "Incorrect"}</p>
              <p className="text-lg font-bold text-destructive">{activeKey.incorrect}</p>
            </div>
            <div className="bg-card rounded-lg border p-2">
              <p className="text-[11px] text-muted-foreground">{isHindi ? "सटीकता" : "Accuracy"}</p>
              <p className="text-lg font-bold text-primary">
                {activeKey.attempts > 0 ? `${activeKey.accuracy}%` : "—"}
              </p>
            </div>
            <div className="bg-card rounded-lg border p-2">
              <p className="text-[11px] text-muted-foreground">{isHindi ? "प्रतिक्रिया समय" : "Resp. Time"}</p>
              <p className="text-lg font-bold text-foreground">
                {activeKey.avgResponseMs > 0 ? `${activeKey.avgResponseMs}ms` : "—"}
              </p>
            </div>
          </div>

          {activeKey.confusedWith.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-muted-foreground font-medium">
                {isHindi ? "अक्सर भ्रमित अक्षर:" : "Commonly confused with:"}
              </span>
              {activeKey.confusedWith.map((cw) => (
                <Badge key={cw.char} variant="secondary" className="gap-1">
                  <span style={{ fontFamily }}>{cw.char === " " ? "␣" : cw.char}</span>
                  <span className="text-destructive">×{cw.count}</span>
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default KeyboardHeatmapGrid;
