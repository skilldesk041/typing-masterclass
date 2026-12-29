import React from "react";
import { FingerId } from "@/lib/hindi";
import { FingerMetric } from "@/lib/typingAnalytics";

interface HandHeatmapSvgProps {
  fingerMetrics: FingerMetric[];
  leftShare: number;
  rightShare: number;
  selectedFinger: FingerId | null;
  onSelectFinger: (finger: FingerId | null) => void;
  isHindi: boolean;
  colorMode?: "errorRate" | "usage";
}

function getFingerFill(metric: FingerMetric | undefined, colorMode: "errorRate" | "usage", isLeft: boolean): string {
  if (!metric || metric.attempts === 0) return "hsl(var(--muted))";

  if (colorMode === "usage") {
    const intensity = Math.min(1, metric.usageShare / 25);
    if (isLeft) {
      if (intensity > 0.7) return "#0284c7";
      if (intensity > 0.4) return "#0ea5e9";
      if (intensity > 0.15) return "#38bdf8";
      return "#bae6fd";
    } else {
      if (intensity > 0.7) return "#7c3aed";
      if (intensity > 0.4) return "#8b5cf6";
      if (intensity > 0.15) return "#a78bfa";
      return "#ddd6fe";
    }
  }

  // Error-rate semantic scale
  if (metric.errorRate >= 15) return "#ef4444"; // Red
  if (metric.errorRate >= 8) return "#f97316"; // Orange
  if (metric.errorRate >= 4) return "#eab308"; // Yellow
  return "#22c55e"; // Green
}

const HandHeatmapSvg: React.FC<HandHeatmapSvgProps> = ({
  fingerMetrics,
  leftShare,
  rightShare,
  selectedFinger,
  onSelectFinger,
  isHindi,
  colorMode = "errorRate",
}) => {
  const byId = Object.fromEntries(fingerMetrics.map((f) => [f.id, f])) as Record<FingerId, FingerMetric>;

  const toggleFinger = (id: FingerId) => {
    onSelectFinger(selectedFinger === id ? null : id);
  };

  const renderFingerProps = (id: FingerId, isLeft: boolean) => {
    const metric = byId[id];
    const isSelected = selectedFinger === id;
    return {
      fill: getFingerFill(metric, colorMode, isLeft),
      stroke: isSelected ? "#0f172a" : isLeft ? "#38bdf8" : "#a78bfa",
      strokeWidth: isSelected ? 3 : 1.4,
      className: "cursor-pointer transition-all duration-200 hover:opacity-85 outline-none",
      onClick: () => toggleFinger(id),
      role: "button" as const,
      tabIndex: 0,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleFinger(id);
        }
      },
    };
  };

  const thumbMetric = byId.thumb;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 items-end justify-items-center">
        {/* LEFT HAND */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-semibold text-muted-foreground mb-1">
            {isHindi ? "बायाँ हाथ" : "Left Hand"}
          </p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-bold mb-2">
            {leftShare}%
          </span>

          <svg viewBox="0 0 160 195" className="w-full max-w-[148px] h-auto select-none" aria-label="Left Hand Finger Heatmap">
            {/* Palm base */}
            <path
              d="M36 96 C26 98 20 112 22 132 C24 162 46 184 82 184 C114 184 130 162 132 134 C133 116 128 100 118 96 Z"
              fill="hsl(var(--card))"
              stroke="#38bdf8"
              strokeWidth="1.6"
              fillOpacity="0.9"
            />
            {/* Wrist */}
            <rect x="46" y="176" width="66" height="14" rx="6" fill="hsl(var(--muted) / 0.5)" />

            {/* Left Pinky */}
            <g {...renderFingerProps("leftPinky", true)}>
              <rect x="20" y="54" width="20" height="58" rx="10" transform="rotate(-12 30 83)" />
              <title>
                {`${byId.leftPinky?.name}: ${byId.leftPinky?.attempts || 0} attempts, ${byId.leftPinky?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Left Ring */}
            <g {...renderFingerProps("leftRing", true)}>
              <rect x="46" y="24" width="22" height="80" rx="11" transform="rotate(-4 57 64)" />
              <title>
                {`${byId.leftRing?.name}: ${byId.leftRing?.attempts || 0} attempts, ${byId.leftRing?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Left Middle */}
            <g {...renderFingerProps("leftMiddle", true)}>
              <rect x="73" y="12" width="23" height="90" rx="11.5" />
              <title>
                {`${byId.leftMiddle?.name}: ${byId.leftMiddle?.attempts || 0} attempts, ${byId.leftMiddle?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Left Index */}
            <g {...renderFingerProps("leftIndex", true)}>
              <rect x="101" y="28" width="22" height="76" rx="11" transform="rotate(6 112 66)" />
              <title>
                {`${byId.leftIndex?.name}: ${byId.leftIndex?.attempts || 0} attempts, ${byId.leftIndex?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Left Thumb (Spacebar) */}
            <g {...renderFingerProps("thumb", true)}>
              <rect x="116" y="96" width="24" height="52" rx="12" transform="rotate(34 128 122)" />
              <title>
                {`Spacebar (Thumbs): ${thumbMetric?.attempts || 0} attempts, ${thumbMetric?.errorRate || 0}% err`}
              </title>
            </g>
          </svg>
        </div>

        {/* RIGHT HAND */}
        <div className="flex flex-col items-center">
          <p className="text-xs font-semibold text-muted-foreground mb-1">
            {isHindi ? "दायाँ हाथ" : "Right Hand"}
          </p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-bold mb-2">
            {rightShare}%
          </span>

          <svg viewBox="0 0 160 195" className="w-full max-w-[148px] h-auto select-none" aria-label="Right Hand Finger Heatmap">
            {/* Palm base */}
            <path
              d="M42 96 C32 100 27 116 28 134 C30 162 46 184 78 184 C114 184 136 162 138 132 C140 112 134 98 124 96 Z"
              fill="hsl(var(--card))"
              stroke="#a78bfa"
              strokeWidth="1.6"
              fillOpacity="0.9"
            />
            {/* Wrist */}
            <rect x="48" y="176" width="66" height="14" rx="6" fill="hsl(var(--muted) / 0.5)" />

            {/* Right Thumb (Spacebar) */}
            <g {...renderFingerProps("thumb", false)}>
              <rect x="20" y="96" width="24" height="52" rx="12" transform="rotate(-34 32 122)" />
              <title>
                {`Spacebar (Thumbs): ${thumbMetric?.attempts || 0} attempts, ${thumbMetric?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Right Index */}
            <g {...renderFingerProps("rightIndex", false)}>
              <rect x="37" y="28" width="22" height="76" rx="11" transform="rotate(-6 48 66)" />
              <title>
                {`${byId.rightIndex?.name}: ${byId.rightIndex?.attempts || 0} attempts, ${byId.rightIndex?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Right Middle */}
            <g {...renderFingerProps("rightMiddle", false)}>
              <rect x="64" y="12" width="23" height="90" rx="11.5" />
              <title>
                {`${byId.rightMiddle?.name}: ${byId.rightMiddle?.attempts || 0} attempts, ${byId.rightMiddle?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Right Ring */}
            <g {...renderFingerProps("rightRing", false)}>
              <rect x="92" y="24" width="22" height="80" rx="11" transform="rotate(4 103 64)" />
              <title>
                {`${byId.rightRing?.name}: ${byId.rightRing?.attempts || 0} attempts, ${byId.rightRing?.errorRate || 0}% err`}
              </title>
            </g>

            {/* Right Pinky */}
            <g {...renderFingerProps("rightPinky", false)}>
              <rect x="120" y="54" width="20" height="58" rx="10" transform="rotate(12 130 83)" />
              <title>
                {`${byId.rightPinky?.name}: ${byId.rightPinky?.attempts || 0} attempts, ${byId.rightPinky?.errorRate || 0}% err`}
              </title>
            </g>
          </svg>
        </div>
      </div>

      {/* Spacebar separate pill */}
      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={() => toggleFinger("thumb")}
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
            selectedFinger === "thumb"
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
          }`}
        >
          {isHindi ? "स्पेसबार (अंगूठे):" : "Spacebar (Thumbs):"}{" "}
          <strong className="ml-1">{thumbMetric?.attempts || 0}</strong>{" "}
          {thumbMetric && thumbMetric.attempts > 0 ? `(${thumbMetric.errorRate}% err)` : ""}
        </button>
      </div>

      <p className="text-[11px] text-center text-muted-foreground leading-snug">
        {isHindi
          ? "नोट: उंगली विश्लेषण अनुशंसित टच-टाइपिंग असाइनमेंट पर आधारित अनुमानित प्रदर्शन है।"
          : "Estimated finger performance based on standard touch-typing assignments."}
      </p>
    </div>
  );
};

export default HandHeatmapSvg;
