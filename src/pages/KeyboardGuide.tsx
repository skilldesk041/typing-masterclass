import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdLayout from "@/components/AdLayout";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { Download, Search, RotateCcw, Printer, Keyboard } from "lucide-react";
import HandPositionGuide from "@/components/HandPositionGuide";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import SEO from "@/components/SEO";
import VirtualHindiKeyboard from "@/components/hindi/VirtualHindiKeyboard";
import {
  FINGER_LABELS,
  HINDI_LAYOUT_LIST,
  HindiLayoutId,
  LEGACY_LAYOUT_LIST,
  UNICODE_LAYOUT_LIST,
  evaluateHindiInput,
  findKeysForCharacter,
  formatMatraForDisplay,
  generateHindiLessonsForLayout,
  getCompatibleFonts,
  getEncodingLabel,
  getFontCssFamily,
  getLayoutDefinition,
  getNextKeyHint,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";

interface EnglishKeyData {
  char: string;
  finger: string;
  width?: string;
}

const ENGLISH_KEYBOARD_ROWS: EnglishKeyData[][] = [
  [
    { char: "`", finger: "leftPinky" },
    { char: "1", finger: "leftPinky" },
    { char: "2", finger: "leftRing" },
    { char: "3", finger: "leftMiddle" },
    { char: "4", finger: "leftIndex" },
    { char: "5", finger: "leftIndex" },
    { char: "6", finger: "rightIndex" },
    { char: "7", finger: "rightIndex" },
    { char: "8", finger: "rightMiddle" },
    { char: "9", finger: "rightRing" },
    { char: "0", finger: "rightPinky" },
    { char: "-", finger: "rightPinky" },
    { char: "=", finger: "rightPinky" },
    { char: "Delete", finger: "rightPinky", width: "w-20" },
  ],
  [
    { char: "Tab", finger: "leftPinky", width: "w-16" },
    { char: "Q", finger: "leftPinky" },
    { char: "W", finger: "leftRing" },
    { char: "E", finger: "leftMiddle" },
    { char: "R", finger: "leftIndex" },
    { char: "T", finger: "leftIndex" },
    { char: "Y", finger: "rightIndex" },
    { char: "U", finger: "rightIndex" },
    { char: "I", finger: "rightMiddle" },
    { char: "O", finger: "rightRing" },
    { char: "P", finger: "rightPinky" },
    { char: "[", finger: "rightPinky" },
    { char: "]", finger: "rightPinky" },
    { char: "\\", finger: "rightPinky" },
  ],
  [
    { char: "Caps", finger: "leftPinky", width: "w-20" },
    { char: "A", finger: "leftPinky" },
    { char: "S", finger: "leftRing" },
    { char: "D", finger: "leftMiddle" },
    { char: "F", finger: "leftIndex" },
    { char: "G", finger: "leftIndex" },
    { char: "H", finger: "rightIndex" },
    { char: "J", finger: "rightIndex" },
    { char: "K", finger: "rightMiddle" },
    { char: "L", finger: "rightRing" },
    { char: ";", finger: "rightPinky" },
    { char: "'", finger: "rightPinky" },
    { char: "Return", finger: "rightPinky", width: "w-24" },
  ],
  [
    { char: "Shift", finger: "leftPinky", width: "w-28" },
    { char: "Z", finger: "leftPinky" },
    { char: "X", finger: "leftRing" },
    { char: "C", finger: "leftMiddle" },
    { char: "V", finger: "leftIndex" },
    { char: "B", finger: "leftIndex" },
    { char: "N", finger: "rightIndex" },
    { char: "M", finger: "rightIndex" },
    { char: ",", finger: "rightMiddle" },
    { char: ".", finger: "rightRing" },
    { char: "/", finger: "rightPinky" },
    { char: "Shift", finger: "rightPinky", width: "w-28" },
  ],
  [
    { char: "Control", finger: "leftPinky", width: "w-20" },
    { char: "Alt", finger: "leftPinky", width: "w-16" },
    { char: "Cmd", finger: "leftPinky", width: "w-16" },
    { char: "Space", finger: "thumb", width: "flex-1" },
    { char: "Alt", finger: "rightPinky", width: "w-16" },
    { char: "Fn", finger: "rightPinky", width: "w-16" },
    { char: "Control", finger: "rightPinky", width: "w-20" },
  ],
];

const ENGLISH_FINGER_BG: Record<string, string> = {
  leftPinky: "bg-rose-500/15 border-rose-400/70",
  leftRing: "bg-orange-500/15 border-orange-400/70",
  leftMiddle: "bg-amber-500/15 border-amber-400/70",
  leftIndex: "bg-emerald-500/15 border-emerald-400/70",
  rightIndex: "bg-cyan-500/15 border-cyan-400/70",
  rightMiddle: "bg-blue-500/15 border-blue-400/70",
  rightRing: "bg-violet-500/15 border-violet-400/70",
  rightPinky: "bg-pink-500/15 border-pink-400/70",
  thumb: "bg-muted border-border",
};

interface EnglishDrill {
  id: string;
  title: string;
  description: string;
  text: string;
  finger: string;
}

const ENGLISH_DRILLS: EnglishDrill[] = [
  {
    id: "en-all-rows",
    title: "All Rows Combined",
    description: "Practice mixing all English keyboard rows together",
    text: "the quick brown fox jumps over the lazy dog pack my box with five dozen liquor jugs",
    finger: "All Fingers",
  },
  {
    id: "en-home-row",
    title: "Home Row (ASDF JKL;)",
    description: "Master home row finger placement",
    text: "asdf jkl; asdf jkl; aaa sss ddd fff jjj kkk lll ;;; fall jak lads flask salad",
    finger: "leftPinky",
  },
  {
    id: "en-top-row",
    title: "Top Row (QWERT YUIOP)",
    description: "Practice top row letter reach",
    text: "qwert yuiop qqq www eee rrr ttt yyy uuu iii ooo ppp query power type writer quote",
    finger: "leftIndex",
  },
  {
    id: "en-bottom-row",
    title: "Bottom Row (ZXCVBNM)",
    description: "Practice bottom row letter reach",
    text: "zxcv bnm zzz xxx ccc vvv bbb nnn mmm zoom box cave mint zone climb brown",
    finger: "leftMiddle",
  },
  {
    id: "en-numbers",
    title: "Numbers Row (1-0)",
    description: "Build accuracy on digits 0 through 9",
    text: "123 456 789 000 111 222 333 444 555 666 777 888 999 2026 9876543210",
    finger: "rightPinky",
  },
  {
    id: "en-sentences",
    title: "Full Sentences",
    description: "Common English sentences for speed & rhythm",
    text: "Practice makes perfect. Speed comes with time. Accuracy is key. Keep typing daily.",
    finger: "All Fingers",
  },
];

const MATRA_DEMOS = [
  { label: "ा (aa)", example: "काम" },
  { label: "ि (i)", example: "किस" },
  { label: "ी (ee)", example: "कील" },
  { label: "ु (u)", example: "कुल" },
  { label: "ू (oo)", example: "कूल" },
  { label: "ृ (ri)", example: "कृपा" },
  { label: "े (e)", example: "केला" },
  { label: "ै (ai)", example: "कैसा" },
  { label: "ो (o)", example: "कोमल" },
  { label: "ौ (au)", example: "कौन" },
  { label: "ं (anusvara)", example: "अंग" },
  { label: "ँ (chandrabindu)", example: "आँख" },
];

const SAMYUKT_DEMOS = [
  { char: "क्ष", parts: "क + ् + ष", example: "कक्षा" },
  { char: "त्र", parts: "त + ् + र", example: "मित्र" },
  { char: "ज्ञ", parts: "ज + ् + ञ", example: "ज्ञान" },
  { char: "श्र", parts: "श + ् + र", example: "श्रम" },
  { char: "द्ध", parts: "द + ् + ध", example: "शुद्ध" },
  { char: "क्र", parts: "क + ् + र", example: "क्रम" },
];

const KeyboardGuide = () => {
  const { isHindi } = useLanguage();
  const { hindiConfig, setHindiKeyboardLayout, setHindiFontById, setVirtualKeyboardMode } = useFont();

  // Local guide language defaults to global mode (English is first priority when EN mode is active)
  const [guideLang, setGuideLang] = useState<"en" | "hi">(isHindi ? "hi" : "en");

  useEffect(() => {
    setGuideLang(isHindi ? "hi" : "en");
  }, [isHindi]);

  const showHindiGuide = guideLang === "hi";

  const [activeKey, setActiveKey] = useState<string>("");
  const [searchChar, setSearchChar] = useState("");
  const [searchPhysKey, setSearchPhysKey] = useState("");
  const [selectedDrillIdx, setSelectedDrillIdx] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [activeCode, setActiveCode] = useState("");
  const keyboardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const compatibleFonts = getCompatibleFonts(layoutDef.encoding);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);
  const hindiDrills = generateHindiLessonsForLayout(hindiConfig.layout);

  const activeHindiDrill = hindiDrills[selectedDrillIdx] || hindiDrills[0];
  const activeEnglishDrill = ENGLISH_DRILLS[selectedDrillIdx] || ENGLISH_DRILLS[0];
  const currentDrillText = showHindiGuide ? activeHindiDrill.practiceText : activeEnglishDrill.text;

  const charMatches = searchChar.trim()
    ? findKeysForCharacter(hindiConfig.layout, searchChar.trim())
    : [];

  const physMatch = searchPhysKey.trim()
    ? Object.values(layoutDef.mapping).find(
        (m) => m.label.toLowerCase() === searchPhysKey.trim().toLowerCase()
      )
    : null;

  const elapsedSec = startTime ? Math.max((Date.now() - startTime) / 1000, 1) : 0;

  // Stats
  const hindiEval = showHindiGuide
    ? evaluateHindiInput(currentDrillText, userInput, elapsedSec)
    : null;

  let enErrors = 0;
  if (!showHindiGuide) {
    for (let i = 0; i < userInput.length; i++) {
      if (userInput[i] !== currentDrillText[i]) enErrors++;
    }
  }
  const enWpm =
    !showHindiGuide && elapsedSec > 0
      ? Math.round((userInput.trim().split(/\s+/).filter(Boolean).length) / (elapsedSec / 60))
      : 0;
  const enAccuracy =
    !showHindiGuide && userInput.length > 0
      ? Math.max(0, Math.round(((userInput.length - enErrors) / userInput.length) * 100))
      : 100;

  const displayWpm = showHindiGuide ? hindiEval?.grossWpm ?? 0 : enWpm;
  const displayAccuracy = showHindiGuide ? hindiEval?.accuracy ?? 100 : enAccuracy;
  const displayErrors = showHindiGuide ? hindiEval?.errors ?? 0 : enErrors;

  const nextHint = showHindiGuide
    ? getNextKeyHint(hindiConfig.layout, currentDrillText, userInput)
    : null;

  const hindiEngine = useHindiTypingInput({
    enabled: showHindiGuide,
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: (nextVal) => {
      if (!startTime && nextVal.length > 0) setStartTime(Date.now());
      setUserInput(nextVal);
    },
    targetText: currentDrillText,
    onKeyFeedback: (code) => {
      setActiveCode(code);
      setTimeout(() => setActiveCode(""), 180);
    },
  });

  const handleDownloadPDF = async () => {
    if (!keyboardRef.current) return;
    try {
      const canvas = await html2canvas(keyboardRef.current, { scale: 2, backgroundColor: "#ffffff" });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(showHindiGuide ? `${layoutDef.id}-keyboard-guide.pdf` : "english-keyboard-guide.pdf");
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  const handleRestart = () => {
    setUserInput("");
    setStartTime(null);
    hindiEngine.resetComposition();
    inputRef.current?.focus();
  };

  const switchGuideLanguage = (lang: "en" | "hi") => {
    setGuideLang(lang);
    setSelectedDrillIdx(0);
    setUserInput("");
    setStartTime(null);
    setActiveKey("");
  };

  const targetGraphemes = showHindiGuide ? segmentGraphemes(currentDrillText) : [];
  const typedGraphemes = showHindiGuide ? segmentGraphemes(userInput) : [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Keyboard Guide — English QWERTY & Hindi Keyboard Layouts (Free PDF)"
        description="Free keyboard layout guides for English QWERTY, Hindi InScript, InScript 2, Remington GAIL, Remington CBI, Phonetic, Kruti Dev 010 and DevLys 010."
        keywords="english keyboard guide, qwerty finger guide, hindi keyboard layout, inscript layout, remington gail layout, kruti dev chart"
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Keyboard Guide", path: "/keyboard-guide" }]}
      />
      <Navbar />
      <AdLayout>
        <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
              {showHindiGuide ? "हिंदी कीबोर्ड गाइड" : "Keyboard Guide"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {showHindiGuide
                ? "इंटरैक्टिव चार्ट, कुंजी खोजक, मात्रा डेमो, लेआउट तुलना और लाइव अभ्यास।"
                : "Color-coded English QWERTY finger guide, interactive practice & Hindi layout reference."}
            </p>
          </div>

          {/* Language Switcher + Controls Bar (English First Priority) */}
          <Card>
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* Guide Language Switcher */}
                <div className="inline-flex rounded-lg border border-border p-1 bg-muted/40">
                  <button
                    type="button"
                    onClick={() => switchGuideLanguage("en")}
                    className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                      !showHindiGuide
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => switchGuideLanguage("hi")}
                    className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                      showHindiGuide
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    हिंदी
                  </button>
                </div>

                {/* Hindi Layout & Font Controls (shown only when Hindi guide selected) */}
                {showHindiGuide && (
                  <>
                    <div className="flex items-center gap-2">
                      <Keyboard className="h-4 w-4 text-primary" />
                      <Select
                        value={hindiConfig.layout}
                        onValueChange={(v) => {
                          setHindiKeyboardLayout(v as HindiLayoutId);
                          setUserInput("");
                          setStartTime(null);
                        }}
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Unicode Layouts</SelectLabel>
                            {UNICODE_LAYOUT_LIST.map((l) => (
                              <SelectItem key={l.id} value={l.id}>
                                {l.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                          <SelectGroup>
                            <SelectLabel>Legacy Layouts</SelectLabel>
                            {LEGACY_LAYOUT_LIST.map((l) => (
                              <SelectItem key={l.id} value={l.id}>
                                {l.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>

                    <Select value={hindiConfig.fontId} onValueChange={setHindiFontById}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {compatibleFonts.map((f) => (
                          <SelectItem key={f.id} value={f.id} style={{ fontFamily: f.cssFamily }}>
                            {f.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Badge variant="secondary">{getEncodingLabel(layoutDef.encoding)}</Badge>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
                  <Printer className="h-4 w-4" /> Print
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadPDF} className="gap-1.5">
                  <Download className="h-4 w-4" /> PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="visual" className="w-full">
            <TabsList
              className={`grid w-full max-w-2xl mx-auto ${
                showHindiGuide ? "grid-cols-4" : "grid-cols-2 max-w-md"
              }`}
            >
              <TabsTrigger value="visual">{showHindiGuide ? "Keyboard Chart" : "Visual Guide"}</TabsTrigger>
              {showHindiGuide && <TabsTrigger value="search">Key Finder</TabsTrigger>}
              {showHindiGuide && <TabsTrigger value="matras">Matras &amp; Conjuncts</TabsTrigger>}
              <TabsTrigger value="practice">{showHindiGuide ? "Interactive Practice" : "Practice"}</TabsTrigger>
            </TabsList>

            {/* Tab 1: Visual Chart */}
            <TabsContent value="visual" className="mt-6 space-y-6">
              {!showHindiGuide ? (
                /* ====== ENGLISH QWERTY VISUAL GUIDE ====== */
                <Card>
                  <CardHeader>
                    <CardTitle className="text-center">
                      English QWERTY Keyboard Layout — Color-Coded Finger Guide
                    </CardTitle>
                    <CardDescription className="text-center">
                      Each color shows which finger to use for that key. Place index fingers on <strong>F</strong> and <strong>J</strong>.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="max-w-full overflow-x-auto pb-2">
                      <div
                        ref={keyboardRef}
                        className="mx-auto min-w-[780px] max-w-5xl rounded-xl border border-border bg-muted/30 p-4"
                        aria-label="English QWERTY keyboard finger guide"
                      >
                        <div className="mb-3 flex gap-1" aria-label="Function keys">
                          {["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "PrtSc", "Home", "End"].map((key) => (
                            <div
                              key={key}
                              className="flex h-8 min-w-10 flex-1 items-center justify-center rounded border border-border bg-card text-[10px] font-semibold text-muted-foreground shadow-sm"
                            >
                              {key}
                            </div>
                          ))}
                        </div>
                        {ENGLISH_KEYBOARD_ROWS.map((row, rowIdx) => (
                          <div key={rowIdx} className="flex justify-center gap-1 mb-1">
                            {row.map((keyData, keyIdx) => (
                              <div
                                key={`${rowIdx}-${keyIdx}`}
                                onMouseEnter={() => setActiveKey(keyData.char)}
                                onMouseLeave={() => setActiveKey("")}
                                className={`${keyData.width || "flex-1 min-w-[42px]"} h-12 rounded-md border-2 ${
                                  ENGLISH_FINGER_BG[keyData.finger] || "bg-muted border-border"
                                } flex flex-col items-center justify-center text-xs font-bold text-foreground shadow-sm hover:scale-105 transition-transform cursor-pointer relative`}
                              >
                                <span>{keyData.char}</span>
                                {(keyData.char === "F" || keyData.char === "J") && (
                                  <span className="absolute bottom-1 h-0.5 w-3 rounded-full bg-foreground/50" />
                                )}
                              </div>
                            ))}
                          </div>
                        ))}
                        <div className="mt-2 flex justify-end gap-1" aria-label="Arrow keys">
                          {["←", "↑", "↓", "→"].map((key) => (
                            <div
                              key={key}
                              className="flex h-9 w-12 items-center justify-center rounded border border-border bg-card text-sm font-bold shadow-sm"
                            >
                              {key}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Finger Legend */}
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-xs sm:text-sm">
                      {[
                        { color: "bg-rose-500", label: "Left Pinky" },
                        { color: "bg-orange-500", label: "Left Ring" },
                        { color: "bg-amber-500", label: "Left Middle" },
                        { color: "bg-emerald-500", label: "Left Index" },
                        { color: "bg-cyan-500", label: "Right Index" },
                        { color: "bg-blue-500", label: "Right Middle" },
                        { color: "bg-violet-500", label: "Right Ring" },
                        { color: "bg-pink-500", label: "Right Pinky" },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-2">
                          <span className={`h-4 w-4 rounded-sm ${item.color}`} />
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8">
                      <HandPositionGuide activeKey={activeKey} />
                    </div>
                  </CardContent>
                </Card>
              ) : (
                /* ====== HINDI VISUAL GUIDE ====== */
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                        <span>
                          {layoutDef.name} ({layoutDef.nameHi})
                        </span>
                        <div className="flex gap-1">
                          {layoutDef.examSupport.map((e) => (
                            <Badge key={e} variant="outline" className="text-xs">
                              {e}
                            </Badge>
                          ))}
                        </div>
                      </CardTitle>
                      <CardDescription>{layoutDef.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div ref={keyboardRef}>
                        <VirtualHindiKeyboard
                          layoutId={hindiConfig.layout}
                          fontId={hindiConfig.fontId}
                          mode={hindiConfig.virtualKeyboardMode}
                          onModeChange={setVirtualKeyboardMode}
                          showFingerGuidance={hindiConfig.showFingerGuidance}
                          activeKeyCode={activeCode}
                          nextKeyCode={charMatches[0]?.code}
                          nextKeyShift={charMatches[0]?.shift}
                        />
                      </div>
                      <div className="mt-6">
                        <HandPositionGuide activeFinger={nextHint?.finger} />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Layout Comparison */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Hindi Keyboard Layout Comparison</CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th className="py-2 pr-4">Layout</th>
                            <th className="py-2 pr-4">Category</th>
                            <th className="py-2 pr-4">Encoding</th>
                            <th className="py-2 pr-4">Exams</th>
                          </tr>
                        </thead>
                        <tbody>
                          {HINDI_LAYOUT_LIST.map((l) => (
                            <tr
                              key={l.id}
                              className={`border-b ${
                                l.id === hindiConfig.layout ? "bg-primary/10 font-medium" : ""
                              }`}
                            >
                              <td className="py-2 pr-4">{l.name}</td>
                              <td className="py-2 pr-4 capitalize">{l.category}</td>
                              <td className="py-2 pr-4">{getEncodingLabel(l.encoding)}</td>
                              <td className="py-2 pr-4 text-xs text-muted-foreground">
                                {l.examSupport.join(", ")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                </>
              )}
            </TabsContent>

            {/* Tab 2: Character <-> Physical Key Finder (Hindi) */}
            {showHindiGuide && (
              <TabsContent value="search" className="mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Search className="h-4 w-4 text-primary" /> Find Physical Key for Hindi Character
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input
                        value={searchChar}
                        onChange={(e) => setSearchChar(e.target.value)}
                        placeholder="Paste or type a Hindi char e.g. क, ि, त्र, ज्ञ"
                        style={{ fontFamily: hindiFontFamily }}
                        className="text-lg"
                      />
                      {searchChar.trim() && (
                        <div className="space-y-2">
                          {charMatches.length > 0 ? (
                            charMatches.map((m, idx) => (
                              <div key={idx} className="rounded-lg border p-3 flex items-center justify-between">
                                <div>
                                  <p className="font-mono font-bold text-lg text-primary">
                                    {m.altGr ? "AltGr + " : ""}
                                    {m.shift ? "Shift + " : ""}
                                    {m.label}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {FINGER_LABELS[m.finger].en} ({FINGER_LABELS[m.finger].hi})
                                  </p>
                                </div>
                                <span className="text-2xl font-bold" style={{ fontFamily: hindiFontFamily }}>
                                  {formatMatraForDisplay(m.char)}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-muted-foreground">
                              No direct single-key mapping found in {layoutDef.shortName}. Try composing with halant (्).
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Search className="h-4 w-4 text-primary" /> Find Hindi Output for Physical Key
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Input
                        value={searchPhysKey}
                        onChange={(e) => setSearchPhysKey(e.target.value.slice(0, 2))}
                        placeholder="Enter English key e.g. K, D, F, A, ;"
                        className="text-lg font-mono"
                      />
                      {physMatch ? (
                        <div className="rounded-lg border p-4 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Normal:</span>
                            <span className="text-2xl font-bold" style={{ fontFamily: hindiFontFamily }}>
                              {physMatch.displayNormal || physMatch.normal}
                            </span>
                          </div>
                          {physMatch.shift && (
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Shift + {physMatch.label}:</span>
                              <span className="text-2xl font-bold" style={{ fontFamily: hindiFontFamily }}>
                                {physMatch.displayShift || physMatch.shift}
                              </span>
                            </div>
                          )}
                          {physMatch.altGr && (
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">AltGr + {physMatch.label}:</span>
                              <span className="text-2xl font-bold" style={{ fontFamily: hindiFontFamily }}>
                                {physMatch.altGr}
                              </span>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground pt-1">
                            Finger: <strong>{FINGER_LABELS[physMatch.finger].en}</strong>
                          </p>
                        </div>
                      ) : searchPhysKey.trim() ? (
                        <p className="text-sm text-muted-foreground">
                          No mapping found for key &quot;{searchPhysKey}&quot;.
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            )}

            {/* Tab 3: Matras & Conjuncts (Hindi) */}
            {showHindiGuide && (
              <TabsContent value="matras" className="mt-6 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Matra Typing Reference ({layoutDef.shortName})</CardTitle>
                    <CardDescription>
                      Isolated matras are shown with a dotted circle (◌) for clarity only. Never type the dotted circle.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {MATRA_DEMOS.map((m) => {
                      const matraChar = Array.from(m.label)[0];
                      const hint = findKeysForCharacter(hindiConfig.layout, matraChar)[0];
                      return (
                        <div key={m.label} className="rounded-lg border p-3 text-center">
                          <p className="text-2xl font-bold text-primary" style={{ fontFamily: hindiFontFamily }}>
                            {formatMatraForDisplay(matraChar)}
                          </p>
                          <p className="text-xs text-muted-foreground">{m.label}</p>
                          <p className="text-sm mt-1" style={{ fontFamily: hindiFontFamily }}>
                            उदा.: <strong>{m.example}</strong>
                          </p>
                          {hint && (
                            <Badge variant="outline" className="mt-1 font-mono text-[10px]">
                              {hint.shift ? "Shift+" : ""}
                              {hint.label}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">संयुक्ताक्षर (Conjuncts) Typing Guide</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {SAMYUKT_DEMOS.map((s) => {
                      const hint = findKeysForCharacter(hindiConfig.layout, s.char)[0];
                      return (
                        <div key={s.char} className="rounded-lg border p-3 text-center">
                          <p className="text-3xl font-bold" style={{ fontFamily: hindiFontFamily }}>
                            {s.char}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">{s.parts}</p>
                          <p className="text-sm mt-1" style={{ fontFamily: hindiFontFamily }}>
                            उदा.: {s.example}
                          </p>
                          {hint && (
                            <Badge className="mt-1 font-mono text-[10px]" variant="secondary">
                              Direct: {hint.shift ? "Shift+" : ""}
                              {hint.label}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </TabsContent>
            )}

            {/* Tab 4: Interactive Practice (English & Hindi) */}
            <TabsContent value="practice" className="mt-6 space-y-5">
              <div className="flex flex-wrap gap-2 justify-center">
                {(showHindiGuide ? hindiDrills.slice(0, 8) : ENGLISH_DRILLS).map((d, idx) => (
                  <Button
                    key={d.id}
                    size="sm"
                    variant={selectedDrillIdx === idx ? "default" : "outline"}
                    onClick={() => {
                      setSelectedDrillIdx(idx);
                      setUserInput("");
                      setStartTime(null);
                      hindiEngine.resetComposition();
                      setTimeout(() => inputRef.current?.focus(), 50);
                    }}
                  >
                    {"titleHi" in d ? d.titleHi : d.title}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto">
                <Card className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">WPM</p>
                  <p className="text-2xl font-bold">{displayWpm}</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Accuracy</p>
                  <p className="text-2xl font-bold text-success">{displayAccuracy}%</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">Errors</p>
                  <p className="text-2xl font-bold text-destructive">{displayErrors}</p>
                </Card>
              </div>

              <Progress
                value={Math.min(100, (userInput.length / Math.max(currentDrillText.length, 1)) * 100)}
                className="h-2 max-w-3xl mx-auto"
              />

              <Card className="max-w-4xl mx-auto">
                <CardContent className="p-4 sm:p-6 space-y-4">
                  <div
                    className="text-xl sm:text-2xl leading-relaxed p-3 rounded-lg bg-muted/30"
                    style={{
                      fontFamily: showHindiGuide ? hindiFontFamily : "monospace",
                      lineHeight: showHindiGuide ? 1.9 : 1.7,
                    }}
                  >
                    {showHindiGuide
                      ? targetGraphemes.map((g, i) => (
                          <span
                            key={i}
                            className={
                              i < typedGraphemes.length
                                ? typedGraphemes[i] === g
                                  ? "text-success"
                                  : "text-destructive bg-destructive/15 rounded"
                                : i === typedGraphemes.length
                                  ? "bg-primary/20 underline decoration-primary"
                                  : "text-muted-foreground"
                            }
                          >
                            {g}
                          </span>
                        ))
                      : currentDrillText.split("").map((ch, i) => (
                          <span
                            key={i}
                            className={
                              i < userInput.length
                                ? userInput[i] === ch
                                  ? "text-success"
                                  : "text-destructive bg-destructive/15 rounded"
                                : i === userInput.length
                                  ? "bg-primary/20 underline decoration-primary"
                                  : "text-muted-foreground"
                            }
                          >
                            {ch}
                          </span>
                        ))}
                  </div>

                  <textarea
                    ref={inputRef}
                    value={userInput}
                    onKeyDown={showHindiGuide ? hindiEngine.handleKeyDown : undefined}
                    onChange={
                      showHindiGuide
                        ? hindiEngine.handleChange
                        : (e) => {
                            if (!startTime && e.target.value.length > 0) setStartTime(Date.now());
                            setUserInput(e.target.value.slice(0, currentDrillText.length));
                          }
                    }
                    className="w-full p-4 text-xl border-2 border-border rounded-lg focus:outline-none focus:border-primary resize-none bg-background"
                    style={{ fontFamily: showHindiGuide ? hindiFontFamily : "monospace" }}
                    placeholder={
                      showHindiGuide
                        ? `यहाँ ${layoutDef.shortName} में अभ्यास करें...`
                        : "Start typing here..."
                    }
                    rows={3}
                    spellCheck={false}
                  />

                  <div className="flex justify-center">
                    <Button variant="outline" onClick={handleRestart} className="gap-2">
                      <RotateCcw className="h-4 w-4" /> Restart Drill
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {showHindiGuide ? (
                <VirtualHindiKeyboard
                  layoutId={hindiConfig.layout}
                  fontId={hindiConfig.fontId}
                  mode={hindiConfig.virtualKeyboardMode}
                  onModeChange={setVirtualKeyboardMode}
                  showFingerGuidance={hindiConfig.showFingerGuidance}
                  activeKeyCode={activeCode}
                  nextKeyCode={nextHint?.code}
                  nextKeyShift={nextHint?.shift}
                  nextKeyAltGr={nextHint?.altGr}
                  onKeyPress={(char, code) => {
                    hindiEngine.insertVirtualKey(char, code, inputRef.current);
                    inputRef.current?.focus();
                  }}
                />
              ) : (
                <HandPositionGuide activeFinger={activeEnglishDrill.finger} />
              )}
            </TabsContent>
          </Tabs>
        </main>
        <Footer />
      </AdLayout>
    </div>
  );
};

export default KeyboardGuide;
