import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Hand,
  Keyboard,
  Lightbulb,
  Play,
  Target,
  TrendingUp,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { useStudent } from "@/contexts/StudentContext";
import { FingerId, getFontCssFamily } from "@/lib/hindi";
import {
  AnalyticsLanguage,
  AnalyticsLayout,
  DateRangePreset,
  FingerMetric,
  HeatmapMetricMode,
  KeyMetric,
  PracticeModeFilter,
  TargetedPracticeMode,
  TrendGrouping,
  computeDashboardAnalytics,
  exportAnalyticsCSV,
  exportAnalyticsPDF,
  formatDurationHMS,
  getAvailableLayouts,
} from "@/lib/typingAnalytics";
import HandHeatmapSvg from "@/components/heatmap/HandHeatmapSvg";
import KeyboardHeatmapGrid from "@/components/heatmap/KeyboardHeatmapGrid";
import TargetedPracticeDialog from "@/components/heatmap/TargetedPracticeDialog";

type DashboardTab =
  | "overview"
  | "keyboard"
  | "fingers"
  | "errors"
  | "trends"
  | "plan";

type SortCol = "name" | "attempts" | "errors" | "errorRate" | "accuracy" | "avgResponseMs";

const FingerHeatmap = () => {
  const { isHindi } = useLanguage();
  const { hindiConfig } = useFont();
  const { profile } = useStudent();

  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [dateRange, setDateRange] = useState<DateRangePreset>("7d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [language, setLanguage] = useState<AnalyticsLanguage>(isHindi ? "hi" : "en");
  const [layout, setLayout] = useState<AnalyticsLayout>(isHindi ? hindiConfig.layout : "qwerty");
  const [modeFilter, setModeFilter] = useState<PracticeModeFilter>("all");

  const [metricMode, setMetricMode] = useState<HeatmapMetricMode>("errorRate");
  const [showShift, setShowShift] = useState(false);
  const [selectedFinger, setSelectedFinger] = useState<FingerId | null>(null);
  const [selectedKeyCode, setSelectedKeyCode] = useState<string | null>(null);

  const [handFilter, setHandFilter] = useState<"all" | "left" | "right" | "both">("all");
  const [sortCol, setSortCol] = useState<SortCol>("errorRate");
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedFinger, setExpandedFinger] = useState<FingerId | null>(null);
  const [trendGrouping, setTrendGrouping] = useState<TrendGrouping>("day");

  const [refreshTick, setRefreshTick] = useState(0);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [practiceMode, setPracticeMode] = useState<TargetedPracticeMode>("mixed-weak");
  const [practiceChars, setPracticeChars] = useState<string[]>([]);

  const availableLayouts = useMemo(() => getAvailableLayouts(language), [language]);

  const handleLanguageChange = (nextLang: AnalyticsLanguage) => {
    setLanguage(nextLang);
    if (nextLang === "hi") {
      setLayout(hindiConfig.layout);
    } else if (nextLang === "en") {
      setLayout("qwerty");
    }
    setSelectedKeyCode(null);
    setSelectedFinger(null);
  };

  const filters = useMemo(
    () => ({
      userId: profile?.uid,
      dateRange,
      customStart,
      customEnd,
      language,
      layout,
      mode: modeFilter,
    }),
    [profile?.uid, dateRange, customStart, customEnd, language, layout, modeFilter]
  );

  const analytics = useMemo(
    () => computeDashboardAnalytics(filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, refreshTick]
  );

  const trends = useMemo(() => analytics.buildTrends(trendGrouping), [analytics, trendGrouping]);

  const activeFontFamily = language === "hi" ? getFontCssFamily(hindiConfig.fontId) : undefined;
  const practiceLang: "en" | "hi" = language === "hi" ? "hi" : "en";

  const openPractice = (mode: TargetedPracticeMode, chars: string[] = []) => {
    setPracticeMode(mode);
    setPracticeChars(chars);
    setPracticeOpen(true);
  };

  const handlePracticeKey = (key: KeyMetric) => {
    openPractice("single-key", [key.char]);
  };

  const handleSort = (col: SortCol) => {
    if (sortCol === col) {
      setSortAsc((a) => !a);
    } else {
      setSortCol(col);
      setSortAsc(col === "name");
    }
  };

  const sortedFingers = useMemo(() => {
    let list = [...analytics.fingerMetrics];
    if (handFilter !== "all") {
      list = list.filter((f) => f.hand === handFilter);
    }
    list.sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (typeof av === "string" && typeof bv === "string") {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return list;
  }, [analytics.fingerMetrics, handFilter, sortCol, sortAsc]);

  const fingerChartData = useMemo(
    () =>
      analytics.fingerMetrics
        .filter((f) => f.id !== "thumb")
        .map((f) => ({
          name: isHindi ? f.nameHi : f.name.replace("Left ", "L ").replace("Right ", "R "),
          errorRate: f.errorRate,
          accuracy: f.accuracy,
          responseMs: f.avgResponseMs,
          attempts: f.attempts,
        })),
    [analytics.fingerMetrics, isHindi]
  );

  const tabs: { id: DashboardTab; en: string; hi: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", en: "Overview", hi: "समग्र विश्लेषण", icon: BarChart3 },
    { id: "keyboard", en: "Keyboard Heatmap", hi: "हीटमैप दृश्य", icon: Keyboard },
    { id: "fingers", en: "Finger Analysis", hi: "उंगली-वार रिपोर्ट", icon: Hand },
    { id: "errors", en: "Error Analysis", hi: "गलती विश्लेषण", icon: Target },
    { id: "trends", en: "Performance Trends", hi: "प्रदर्शन रुझान", icon: TrendingUp },
    { id: "plan", en: "Improvement Plan", hi: "सुधार सुझाव", icon: Lightbulb },
  ];

  const renderDeltaBadge = (val: number | null, invert = false) => {
    if (val === null) return null;
    const good = invert ? val <= 0 : val >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
          good
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
            : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
        }`}
      >
        {good ? "↑" : "↓"} {val >= 0 ? `+${val}%` : `${val}%`}
      </span>
    );
  };

  const EmptyState = () => (
    <Card className="p-10 text-center space-y-3 border-dashed">
      <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
        <Hand className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-bold text-foreground">
        {isHindi ? "इस फ़िल्टर के लिए अभी कोई टाइपिंग डेटा नहीं है" : "No typing data found for this filter"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-md mx-auto">
        {isHindi
          ? "हम कभी नकली डेटा नहीं दिखाते। अपना पहला लक्षित अभ्यास शुरू करें या ऊपर से तारीख/भाषा फ़िल्टर बदलें।"
          : "We never show fabricated statistics. Start a targeted practice session or adjust your date/language filter above."}
      </p>
      <Button onClick={() => openPractice("home-row")} className="gap-2 mt-2">
        <Play className="h-4 w-4" />
        {isHindi ? "पहला अभ्यास शुरू करें" : "Start Your First Practice"}
      </Button>
    </Card>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title={isHindi ? "फिंगर हीटमैप — टाइपिंग विश्लेषण डैशबोर्ड" : "Finger Heatmap — Interactive Typing Analytics"}
        description="Analyze your real typing performance, weak keys, estimated finger accuracy, error patterns, and trends with targeted practice."
        keywords="finger heatmap, keyboard heatmap, typing analytics, hindi typing analysis"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "फिंगर हीटमैप" : "Finger Heatmap", path: "/finger-heatmap" },
        ]}
      />
      <Navbar />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Compact Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-sky-100 dark:bg-primary/15 flex items-center justify-center shrink-0">
              <Hand className="h-6 w-6 text-sky-600 dark:text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-foreground leading-tight">
                {isHindi ? "फिंगर हीटमैप" : "Finger Heatmap"}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">
                {isHindi
                  ? "जानें कि आप किस उंगली से कितनी टाइपिंग कर रहे हैं, कहाँ गलतियाँ हो रही हैं और किन कुंजियों पर अभ्यास की जरूरत है।"
                  : "Track real key accuracy, estimated finger performance, error patterns, and targeted drills."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Export Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 h-9 bg-card">
                  <Download className="h-4 w-4" />
                  {isHindi ? "रिपोर्ट" : "Export"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => exportAnalyticsCSV(analytics, filters)}
                  className="cursor-pointer gap-2"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => exportAnalyticsPDF(analytics, filters)}
                  className="cursor-pointer gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Export PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              size="sm"
              className="gap-1.5 h-9 bg-primary hover:bg-primary/90 text-primary-foreground px-4"
              onClick={() =>
                openPractice(
                  analytics.errorBreakdown.mostMistyped.length > 0 ? "mixed-weak" : "home-row",
                  analytics.errorBreakdown.mostMistyped.slice(0, 5).map((k) => k.char)
                )
              }
            >
              <Play className="h-3.5 w-3.5 fill-current/20" />
              {isHindi ? "अभ्यास शुरू करें" : "Start Targeted Practice"}
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-card border border-border/80 rounded-xl p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-muted-foreground ml-1" />
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRangePreset)}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">{isHindi ? "आज" : "Today"}</SelectItem>
                <SelectItem value="7d">{isHindi ? "पिछले 7 दिन" : "Last 7 Days"}</SelectItem>
                <SelectItem value="30d">{isHindi ? "पिछले 30 दिन" : "Last 30 Days"}</SelectItem>
                <SelectItem value="90d">{isHindi ? "पिछले 90 दिन" : "Last 90 Days"}</SelectItem>
                <SelectItem value="all">{isHindi ? "सभी समय" : "All Time"}</SelectItem>
                <SelectItem value="custom">{isHindi ? "कस्टम अवधि" : "Custom Range"}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {dateRange === "custom" && (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 text-xs w-[135px]"
              />
              <span className="text-xs text-muted-foreground">–</span>
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 text-xs w-[135px]"
              />
            </div>
          )}

          <Select value={language} onValueChange={(v) => handleLanguageChange(v as AnalyticsLanguage)}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="hi">हिंदी (Hindi)</SelectItem>
              <SelectItem value="all">{isHindi ? "सभी भाषाएँ" : "All Languages"}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={layout} onValueChange={(v) => setLayout(v as AnalyticsLayout)}>
            <SelectTrigger className="w-[155px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableLayouts.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={modeFilter} onValueChange={(v) => setModeFilter(v as PracticeModeFilter)}>
            <SelectTrigger className="w-[130px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{isHindi ? "सभी मोड" : "All Modes"}</SelectItem>
              <SelectItem value="test">{isHindi ? "टेस्ट" : "Tests"}</SelectItem>
              <SelectItem value="lesson">{isHindi ? "पाठ" : "Lessons"}</SelectItem>
              <SelectItem value="drill">{isHindi ? "ड्रिल" : "Drills"}</SelectItem>
              <SelectItem value="exam">{isHindi ? "परीक्षा" : "Exams"}</SelectItem>
              <SelectItem value="game">{isHindi ? "गेम्स" : "Games"}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 px-4 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap border transition-all shrink-0 ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-foreground/80 border-border/80 hover:bg-muted/60"
                }`}
              >
                <Icon className="h-4 w-4" />
                {isHindi ? tab.hi : tab.en}
              </button>
            );
          })}
        </div>

        {/* Performance Summary Cards (Always Visible) */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-3">
          <Card className="p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-sky-100 dark:bg-sky-500/15 flex items-center justify-center shrink-0">
                <Zap className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-foreground leading-none">
                  {analytics.summary.avgWpm} <span className="text-xs font-semibold">WPM</span>
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">{isHindi ? "औसत गति" : "Avg. Speed"}</p>
              </div>
            </div>
            {renderDeltaBadge(analytics.summary.deltas.wpm)}
          </Card>

          <Card className="p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/15 flex items-center justify-center shrink-0">
                <Target className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-foreground leading-none">
                  {analytics.summary.avgAccuracy}%
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">{isHindi ? "औसत सटीकता" : "Avg. Accuracy"}</p>
              </div>
            </div>
            {renderDeltaBadge(analytics.summary.deltas.accuracy)}
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-500/15 flex items-center justify-center shrink-0">
              <Keyboard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-foreground leading-none">
                {analytics.summary.totalKeystrokes.toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                {isHindi ? "कुल अक्षर" : "Keystrokes"} · {analytics.summary.totalSessions}{" "}
                {isHindi ? "सत्र" : "sessions"}
              </p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center shrink-0">
              <XCircle className="h-5 w-5 text-destructive" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-foreground leading-none">
                {analytics.summary.incorrectKeystrokes.toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                {isHindi ? "कुल गलतियाँ" : "Errors"} ({analytics.summary.errorRate}%)
              </p>
            </div>
          </Card>

          <Card className="p-4 flex items-center gap-3 col-span-2 md:col-span-4 xl:col-span-1">
            <div className="h-10 w-10 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 flex items-center justify-center shrink-0">
              <Clock className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-foreground leading-none">
                {formatDurationHMS(analytics.summary.totalDurationSec)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 truncate">
                {analytics.summary.mostProblematicFinger
                  ? `${isHindi ? "कठिन:" : "Weak:"} ${
                      isHindi
                        ? analytics.summary.mostProblematicFinger.nameHi
                        : analytics.summary.mostProblematicFinger.name
                    }`
                  : isHindi
                    ? "कुल अभ्यास समय"
                    : "Total Practice Time"}
              </p>
            </div>
          </Card>
        </div>

        {/* Empty State Banner */}
        {!analytics.hasAnyData ? (
          <EmptyState />
        ) : (
          <>
            {/* ========== TAB 1: OVERVIEW ========== */}
            {activeTab === "overview" && (
              <div className="space-y-5">
                {/* Main Middle Row: Keyboard Heatmap + Hands + Finger Usage */}
                <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_0.9fr_0.85fr] gap-5">
                  <Card className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Keyboard className="h-4 w-4 text-primary" />
                        {isHindi ? "कीबोर्ड हीटमैप" : "Keyboard Heatmap"}
                      </h2>
                      <Badge variant="outline" className="text-[11px]">
                        {layout}
                      </Badge>
                    </div>
                    <KeyboardHeatmapGrid
                      keyMetrics={analytics.keyMetrics}
                      metricMode={metricMode}
                      onMetricModeChange={setMetricMode}
                      showShift={showShift}
                      onToggleShift={setShowShift}
                      selectedFinger={selectedFinger}
                      selectedKeyCode={selectedKeyCode}
                      onSelectKey={setSelectedKeyCode}
                      onPracticeKey={handlePracticeKey}
                      isHindi={isHindi}
                      fontFamily={activeFontFamily}
                    />
                  </Card>

                  <Card className="p-5 flex flex-col justify-between">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                      <Hand className="h-4 w-4 text-primary" />
                      {isHindi ? "हाथ उपयोग (उंगली-वार)" : "Hand Usage (Estimated)"}
                    </h2>
                    <HandHeatmapSvg
                      fingerMetrics={analytics.fingerMetrics}
                      leftShare={analytics.handComparison.left.share}
                      rightShare={analytics.handComparison.right.share}
                      selectedFinger={selectedFinger}
                      onSelectFinger={setSelectedFinger}
                      isHindi={isHindi}
                      colorMode={metricMode === "usage" ? "usage" : "errorRate"}
                    />
                  </Card>

                  <Card className="p-5">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      {isHindi ? "उंगली-वार उपयोग" : "Finger-wise Usage"}
                    </h2>
                    <div className="space-y-2.5">
                      {analytics.fingerMetrics
                        .filter((f) => f.id !== "thumb")
                        .map((f) => {
                          const isLeft = f.hand === "left";
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSelectedFinger(selectedFinger === f.id ? null : f.id)}
                              className={`w-full flex items-center gap-2.5 text-left rounded-lg px-1.5 py-1 transition-colors ${
                                selectedFinger === f.id ? "bg-primary/10" : "hover:bg-muted/50"
                              }`}
                            >
                              <span
                                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                  isLeft ? "bg-sky-500" : "bg-violet-500"
                                }`}
                              />
                              <span className="text-xs font-medium text-foreground w-24 truncate">
                                {isHindi ? f.nameHi : f.name}
                              </span>
                              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${isLeft ? "bg-sky-500" : "bg-violet-500"}`}
                                  style={{ width: `${Math.min(100, f.usageShare * 2.5)}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-foreground w-9 text-right">
                                {Math.round(f.usageShare)}%
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  </Card>
                </div>

                {/* Bottom Row: Problem Keys + Trend Chart + Suggestions */}
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.25fr_1fr] gap-5">
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      {isHindi ? "समस्या वाली कुंजियाँ" : "Problem Keys"}
                    </h2>
                    {analytics.errorBreakdown.mostMistyped.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-6 text-center">
                        {isHindi
                          ? "प्रति-कुंजी डेटा के लिए एक लक्षित अभ्यास सत्र पूरा करें।"
                          : "Complete a practice session to populate per-key error stats."}
                      </p>
                    ) : (
                      <div className="grid grid-cols-5 gap-2">
                        {analytics.errorBreakdown.mostMistyped.slice(0, 5).map((k) => (
                          <button
                            key={k.code}
                            type="button"
                            onClick={() => handlePracticeKey(k)}
                            className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 p-2.5 text-center hover:scale-105 transition-transform"
                          >
                            <div
                              className="text-lg font-bold text-foreground leading-none"
                              style={{ fontFamily: activeFontFamily }}
                            >
                              {k.code === "Space" ? "␣" : k.char}
                            </div>
                            <p className="text-[10px] font-semibold text-destructive mt-1.5">
                              {k.incorrect} {isHindi ? "गलती" : "err"}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Activity className="h-4 w-4 text-primary" />
                        {isHindi ? "समय के साथ प्रदर्शन" : "Performance Over Time"}
                      </h2>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-sky-600 font-medium">
                          <span className="h-2 w-2 rounded-full bg-sky-500" /> WPM
                        </span>
                        <span className="inline-flex items-center gap-1 text-violet-600 font-medium">
                          <span className="h-2 w-2 rounded-full bg-violet-500" /> Acc%
                        </span>
                      </div>
                    </div>
                    <div className="h-[180px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trends} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey="bucket" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis yAxisId="left" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            domain={[0, 100]}
                            tick={{ fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "hsl(var(--card))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "10px",
                              fontSize: "12px",
                            }}
                          />
                          <Line yAxisId="left" type="monotone" dataKey="wpm" stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 3 }} />
                          <Line yAxisId="right" type="monotone" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                      <Lightbulb className="h-4 w-4 text-amber-500" />
                      {isHindi ? "सुधार के सुझाव" : "Improvement Tips"}
                    </h2>
                    {analytics.recommendations.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4">
                        {isHindi
                          ? "अधिक सत्र पूरा करने के बाद व्यक्तिगत सुझाव यहाँ दिखेंगे।"
                          : "Complete more sessions to unlock personalized recommendations."}
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {analytics.recommendations.slice(0, 4).map((rec) => (
                          <li key={rec.id} className="flex items-start gap-2 text-xs text-foreground/90">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{isHindi ? rec.titleHi : rec.title}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </div>
              </div>
            )}

            {/* ========== TAB 2: KEYBOARD HEATMAP ========== */}
            {activeTab === "keyboard" && (
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-foreground">
                      {isHindi ? "पूर्ण इंटरैक्टिव कीबोर्ड हीटमैप" : "Full Interactive Keyboard Heatmap"}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {isHindi
                        ? "किसी भी कुंजी पर क्लिक करके उसकी सटीकता, प्रतिक्रिया समय और भ्रमित अक्षर देखें।"
                        : "Switch metrics, toggle Shift layer, and click any key to inspect detailed stats."}
                    </p>
                  </div>
                  <Badge variant="outline">{layout}</Badge>
                </div>
                <KeyboardHeatmapGrid
                  keyMetrics={analytics.keyMetrics}
                  metricMode={metricMode}
                  onMetricModeChange={setMetricMode}
                  showShift={showShift}
                  onToggleShift={setShowShift}
                  selectedFinger={selectedFinger}
                  selectedKeyCode={selectedKeyCode}
                  onSelectKey={setSelectedKeyCode}
                  onPracticeKey={handlePracticeKey}
                  isHindi={isHindi}
                  fontFamily={activeFontFamily}
                />
              </Card>
            )}

            {/* ========== TAB 3: FINGER ANALYSIS ========== */}
            {activeTab === "fingers" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5">
                  <Card className="p-5">
                    <h2 className="text-base font-bold text-foreground mb-3">
                      {isHindi ? "दोनों हाथों का हीटमैप" : "Anatomical Hand Heatmap"}
                    </h2>
                    <HandHeatmapSvg
                      fingerMetrics={analytics.fingerMetrics}
                      leftShare={analytics.handComparison.left.share}
                      rightShare={analytics.handComparison.right.share}
                      selectedFinger={selectedFinger}
                      onSelectFinger={setSelectedFinger}
                      isHindi={isHindi}
                    />
                  </Card>

                  <Card className="p-5 space-y-4">
                    <h2 className="text-base font-bold text-foreground">
                      {isHindi ? "बायाँ बनाम दायाँ हाथ तुलना" : "Left Hand vs Right Hand Comparison"}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/50 dark:bg-sky-500/10 p-4 space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-foreground">{isHindi ? "बायाँ हाथ" : "Left Hand"}</span>
                          <Badge>{analytics.handComparison.left.share}%</Badge>
                        </div>
                        <p className="text-2xl font-bold text-sky-700 dark:text-sky-300">
                          {analytics.handComparison.left.accuracy}%{" "}
                          <span className="text-xs font-normal text-muted-foreground">{isHindi ? "सटीकता" : "acc"}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {analytics.handComparison.left.attempts} {isHindi ? "प्रयास" : "attempts"} ·{" "}
                          {analytics.handComparison.left.errors} {isHindi ? "गलतियाँ" : "errors"} (
                          {analytics.handComparison.left.errorRate}%)
                        </p>
                      </div>

                      <div className="rounded-xl border border-violet-200 dark:border-violet-500/30 bg-violet-50/50 dark:bg-violet-500/10 p-4 space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-foreground">{isHindi ? "दायाँ हाथ" : "Right Hand"}</span>
                          <Badge>{analytics.handComparison.right.share}%</Badge>
                        </div>
                        <p className="text-2xl font-bold text-violet-700 dark:text-violet-300">
                          {analytics.handComparison.right.accuracy}%{" "}
                          <span className="text-xs font-normal text-muted-foreground">{isHindi ? "सटीकता" : "acc"}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {analytics.handComparison.right.attempts} {isHindi ? "प्रयास" : "attempts"} ·{" "}
                          {analytics.handComparison.right.errors} {isHindi ? "गलतियाँ" : "errors"} (
                          {analytics.handComparison.right.errorRate}%)
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="rounded-xl border p-3">
                        <p className="text-[11px] text-muted-foreground">{isHindi ? "सबसे कमजोर उंगली" : "Weakest Finger"}</p>
                        <p className="font-bold text-destructive mt-0.5">
                          {analytics.summary.weakestFinger
                            ? isHindi
                              ? analytics.summary.weakestFinger.nameHi
                              : analytics.summary.weakestFinger.name
                            : "—"}
                        </p>
                      </div>
                      <div className="rounded-xl border p-3">
                        <p className="text-[11px] text-muted-foreground">{isHindi ? "सबसे मजबूत उंगली" : "Strongest Finger"}</p>
                        <p className="font-bold text-emerald-600 mt-0.5">
                          {analytics.summary.strongestFinger
                            ? isHindi
                              ? analytics.summary.strongestFinger.nameHi
                              : analytics.summary.strongestFinger.name
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Comparison Table */}
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      {isHindi ? "उंगली प्रदर्शन तुलना तालिका" : "Finger Performance Comparison"}
                    </h2>
                    <div className="flex gap-1.5">
                      {(["all", "left", "right", "both"] as const).map((h) => (
                        <Button
                          key={h}
                          size="sm"
                          variant={handFilter === h ? "default" : "outline"}
                          className="h-7 text-xs capitalize"
                          onClick={() => setHandFilter(h)}
                        >
                          {h === "all"
                            ? isHindi ? "सभी" : "All"
                            : h === "left"
                              ? isHindi ? "बायाँ" : "Left"
                              : h === "right"
                                ? isHindi ? "दायाँ" : "Right"
                                : isHindi ? "स्पेसबार" : "Space"}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-xs text-muted-foreground">
                          {(
                            [
                              ["name", isHindi ? "उंगली" : "Finger"],
                              ["attempts", isHindi ? "प्रयास" : "Attempts"],
                              ["errors", isHindi ? "गलतियाँ" : "Errors"],
                              ["errorRate", isHindi ? "गलती दर" : "Error Rate"],
                              ["accuracy", isHindi ? "सटीकता" : "Accuracy"],
                              ["avgResponseMs", isHindi ? "प्रतिक्रिया" : "Resp. Time"],
                            ] as [SortCol, string][]
                          ).map(([col, label]) => (
                            <th key={col} className="text-left py-2.5 px-2 font-semibold">
                              <button
                                type="button"
                                onClick={() => handleSort(col)}
                                className="inline-flex items-center gap-1 hover:text-foreground"
                              >
                                {label}
                                {sortCol === col &&
                                  (sortAsc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                              </button>
                            </th>
                          ))}
                          <th className="text-right py-2.5 px-2 font-semibold">{isHindi ? "अभ्यास" : "Action"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {sortedFingers.map((f: FingerMetric) => (
                          <React.Fragment key={f.id}>
                            <tr
                              className="hover:bg-muted/40 cursor-pointer transition-colors"
                              onClick={() => setExpandedFinger(expandedFinger === f.id ? null : f.id)}
                            >
                              <td className="py-2.5 px-2 font-medium text-foreground">
                                {isHindi ? f.nameHi : f.name}
                              </td>
                              <td className="py-2.5 px-2">{f.attempts}</td>
                              <td className="py-2.5 px-2 text-destructive font-semibold">{f.errors}</td>
                              <td className="py-2.5 px-2">{f.errorRate}%</td>
                              <td className="py-2.5 px-2 text-primary font-semibold">{f.accuracy}%</td>
                              <td className="py-2.5 px-2 text-muted-foreground">
                                {f.avgResponseMs > 0 ? `${f.avgResponseMs}ms` : "—"}
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPractice(
                                      f.hand === "left" ? "left-hand" : f.hand === "right" ? "right-hand" : "weak-finger",
                                      f.assignedKeys.slice(0, 6)
                                    );
                                  }}
                                >
                                  {isHindi ? "अभ्यास" : "Practice"}
                                </Button>
                              </td>
                            </tr>
                            {expandedFinger === f.id && (
                              <tr className="bg-muted/25">
                                <td colSpan={7} className="p-3 text-xs">
                                  <span className="font-semibold text-foreground mr-2">
                                    {isHindi ? "निर्धारित कुंजियाँ:" : "Assigned Keys:"}
                                  </span>
                                  <div className="inline-flex flex-wrap gap-1.5 mt-1">
                                    {f.assignedKeys.map((k) => (
                                      <Badge key={k} variant="secondary" style={{ fontFamily: activeFontFamily }}>
                                        {k}
                                      </Badge>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {/* ========== TAB 4: ERROR ANALYSIS ========== */}
            {activeTab === "errors" && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: isHindi ? "Shift त्रुटियाँ" : "Shift Errors", val: analytics.errorBreakdown.shiftErrors },
                    { label: isHindi ? "स्पेसबार त्रुटियाँ" : "Spacebar Errors", val: analytics.errorBreakdown.spaceErrors },
                    { label: isHindi ? "मात्रा त्रुटियाँ" : "Hindi Matra Errors", val: analytics.errorBreakdown.matraErrors },
                    { label: isHindi ? "संयुक्ताक्षर त्रुटियाँ" : "Conjunct Errors", val: analytics.errorBreakdown.conjunctErrors },
                    { label: isHindi ? "अंक/चिह्न त्रुटियाँ" : "Number/Symbol Errors", val: analytics.errorBreakdown.numberSymbolErrors },
                    { label: isHindi ? "दोहराई गई गलतियाँ" : "Repeated Errors", val: analytics.errorBreakdown.repeatedErrors },
                    { label: isHindi ? "छूटे अक्षर" : "Missing Chars", val: analytics.errorBreakdown.missingChars },
                    { label: isHindi ? "अतिरिक्त अक्षर" : "Extra Chars", val: analytics.errorBreakdown.extraChars },
                  ].map((item) => (
                    <Card key={item.label} className="p-4">
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                      <p className="text-2xl font-bold text-foreground mt-1">{item.val}</p>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">
                      {isHindi ? "अक्सर भ्रमित कुंजी जोड़े (Expected → Entered)" : "Frequently Confused Key Pairs"}
                    </h3>
                    {analytics.errorBreakdown.confusedPairs.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-6 text-center">
                        {isHindi ? "अभी कोई भ्रमित जोड़ा दर्ज नहीं है।" : "No confused key pairs recorded yet."}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {analytics.errorBreakdown.confusedPairs.map((pair, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/30">
                            <div className="flex items-center gap-2 text-sm font-bold">
                              <kbd className="px-2 py-0.5 rounded bg-card border" style={{ fontFamily: activeFontFamily }}>
                                {pair.expected === " " ? "␣" : pair.expected}
                              </kbd>
                              <span className="text-muted-foreground">→</span>
                              <kbd className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-500/15 border border-red-200 text-destructive" style={{ fontFamily: activeFontFamily }}>
                                {pair.entered === " " ? "␣" : pair.entered}
                              </kbd>
                            </div>
                            <Badge variant="destructive">×{pair.count}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">
                      {isHindi ? "सबसे धीमी प्रतिक्रिया वाली कुंजियाँ" : "Slowest-Response Keys"}
                    </h3>
                    {analytics.errorBreakdown.slowestKeys.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-6 text-center">
                        {isHindi
                          ? "प्रतिक्रिया समय मापने के लिए लक्षित अभ्यास या फास्ट ट्रैक में टाइप करें।"
                          : "Type in Targeted Practice or Fast Track to record keystroke response times."}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {analytics.errorBreakdown.slowestKeys.map((k) => (
                          <div key={k.code} className="flex items-center justify-between p-2.5 rounded-lg border">
                            <span className="font-bold" style={{ fontFamily: activeFontFamily }}>
                              {k.char} <span className="text-xs font-normal text-muted-foreground">({k.label})</span>
                            </span>
                            <span className="text-sm font-semibold text-amber-600">{k.avgResponseMs} ms</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            )}

            {/* ========== TAB 5: PERFORMANCE TRENDS ========== */}
            {activeTab === "trends" && (
              <div className="space-y-5">
                <div className="flex justify-end gap-1.5">
                  {(["day", "week", "month"] as TrendGrouping[]).map((g) => (
                    <Button
                      key={g}
                      size="sm"
                      variant={trendGrouping === g ? "default" : "outline"}
                      className="h-8 text-xs capitalize"
                      onClick={() => setTrendGrouping(g)}
                    >
                      {g === "day" ? (isHindi ? "दैनिक" : "Daily") : g === "week" ? (isHindi ? "साप्ताहिक" : "Weekly") : isHindi ? "मासिक" : "Monthly"}
                    </Button>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">{isHindi ? "WPM प्रगति" : "WPM Over Time"}</h3>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trends}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Area type="monotone" dataKey="wpm" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">{isHindi ? "सटीकता प्रगति (%)" : "Accuracy Over Time (%)"}</h3>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trends}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Line type="monotone" dataKey="accuracy" stroke="#8b5cf6" strokeWidth={2.5} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">{isHindi ? "उंगली-वार गलती दर (%)" : "Finger-wise Error Rate (%)"}</h3>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={fingerChartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="errorRate" fill="#f97316" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-bold text-foreground mb-3">{isHindi ? "कीबोर्ड पंक्ति प्रदर्शन" : "Keyboard Row Performance"}</h3>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.rowMetrics}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis dataKey={isHindi ? "labelHi" : "label"} tick={{ fontSize: 10 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="accuracy" fill="#22c55e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* ========== TAB 6: IMPROVEMENT PLAN ========== */}
            {activeTab === "plan" && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-5">
                <Card className="p-5 space-y-4">
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    {isHindi ? "व्यक्तिगत सुधार योजना" : "Personalized Improvement Plan"}
                  </h2>
                  {analytics.recommendations.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6">
                      {isHindi
                        ? "नए सुझावों के लिए कम से कम 1 टाइपिंग सत्र पूरा करें।"
                        : "Complete at least one typing session to generate rule-based recommendations."}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {analytics.recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  rec.priority === "high"
                                    ? "destructive"
                                    : rec.priority === "medium"
                                      ? "default"
                                      : "secondary"
                                }
                                className="text-[10px] uppercase"
                              >
                                {rec.priority}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                ~{rec.suggestedMinutes} min
                              </span>
                            </div>
                            <h3 className="font-semibold text-foreground text-sm">
                              {isHindi ? rec.titleHi : rec.title}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              {isHindi ? rec.reasonHi : rec.reason}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => openPractice(rec.actionMode)}
                            className="shrink-0 gap-1.5"
                          >
                            <Play className="h-3.5 w-3.5" />
                            {isHindi ? "शुरू करें" : "Start"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-5 space-y-4">
                  <h2 className="text-base font-bold text-foreground">
                    {isHindi ? "दैनिक अभ्यास लक्ष्य" : "Daily Practice Goal"}
                  </h2>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{isHindi ? "आज का समय" : "Practice Duration"}</span>
                      <span>{Math.min(15, Math.round(analytics.summary.totalDurationSec / 60))} / 15 min</span>
                    </div>
                    <Progress
                      value={Math.min(100, (analytics.summary.totalDurationSec / 900) * 100)}
                      className="h-2.5"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{isHindi ? "सटीकता लक्ष्य" : "Accuracy Target"}</span>
                      <span>{analytics.summary.avgAccuracy}% / 95%</span>
                    </div>
                    <Progress
                      value={Math.min(100, (analytics.summary.avgAccuracy / 95) * 100)}
                      className="h-2.5"
                    />
                  </div>
                  <div className="pt-2 border-t text-xs text-muted-foreground">
                    {isHindi
                      ? "सभी सुझाव आपके वास्तविक टाइपिंग डेटा से बनाए गए हैं — हर सत्र के बाद योजना अपने-आप अपडेट होती है।"
                      : "All goals and recommendations are generated dynamically from your real typing history."}
                  </div>
                </Card>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      {/* Targeted Practice Dialog */}
      <TargetedPracticeDialog
        open={practiceOpen}
        onOpenChange={setPracticeOpen}
        language={practiceLang}
        layout={layout}
        initialMode={practiceMode}
        initialTargetChars={practiceChars}
        previousAvgWpm={analytics.summary.avgWpm}
        previousAvgAccuracy={analytics.summary.avgAccuracy}
        previousErrorRate={analytics.summary.errorRate}
        isHindiUI={isHindi}
        fontFamily={activeFontFamily}
        onSessionSaved={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
};

export default FingerHeatmap;
