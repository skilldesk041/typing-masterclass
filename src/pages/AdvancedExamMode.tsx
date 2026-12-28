import { useEffect, useRef, useState, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdLayout from "@/components/AdLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle, Flame, Shield, Timer, RotateCcw, Trophy,
  ArrowRight, CheckCircle2, Keyboard,
} from "lucide-react";
import {
  getRandomParagraph,
  type Difficulty,
  type ExamTag,
} from "@/lib/advancedParagraphs";
import { saveTestRecord } from "@/lib/progressTracker";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import SEO from "@/components/SEO";
import VirtualHindiKeyboard from "@/components/hindi/VirtualHindiKeyboard";
import {
  HINDI_EXAM_PROFILES,
  HindiDifficulty,
  HindiExamTag,
  evaluateHindiInput,
  getFontCssFamily,
  getLayoutDefinition,
  getNextKeyHint,
  getRandomHindiParagraph,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";

const DIFFICULTY_META: Record<Difficulty, { label: string; labelHi: string; color: string; icon: any; desc: string }> = {
  medium: { label: "Medium", labelHi: "मध्यम", color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30", icon: Shield, desc: "Warm-up · basic punctuation" },
  hard: { label: "Hard", labelHi: "कठिन", color: "bg-orange-500/10 text-orange-600 border-orange-500/30", icon: Flame, desc: "Exam level · numbers + symbols" },
  extreme: { label: "Extreme", labelHi: "अत्यधिक कठिन", color: "bg-red-500/10 text-red-600 border-red-500/30", icon: AlertTriangle, desc: "BSF / SSC high-level · stress mode" },
};

const isSymbol = (c: string) => /[^A-Za-z0-9\s]/.test(c);
const isDigit = (c: string) => /[0-9]/.test(c);
const APPEND_THRESHOLD = 200;

const AdvancedExamMode = () => {
  const { isHindi } = useLanguage();
  const { hindiConfig, setVirtualKeyboardMode, setActiveSessionRunning } = useFont();
  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);

  const [difficulty, setDifficulty] = useState<Difficulty>("hard");
  const [hindiDifficulty, setHindiDifficulty] = useState<HindiDifficulty>("medium");
  const [exam, setExam] = useState<ExamTag | "any">("any");
  const [hindiExam, setHindiExam] = useState<HindiExamTag | "any">("cpct");
  const [examModeOn, setExamModeOn] = useState(true);
  const [noBackspace, setNoBackspace] = useState(false);
  const [duration, setDuration] = useState(5); // minutes

  const [text, setText] = useState("");
  const [userInput, setUserInput] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [sessionCount, setSessionCount] = useState(1);
  const [activeCode, setActiveCode] = useState("");
  const [finalStats, setFinalStats] = useState<{
    wpm: number;
    grossWpm: number;
    netWpm: number;
    cpm: number;
    accuracy: number;
    errors: number;
    matraErrors: number;
    words: number;
    minutes: number;
  } | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    document.title = isHindi
      ? "उन्नत हिंदी परीक्षा मोड — CPCT, SSC, BSF, UPSSSC"
      : "Advanced Exam Mode — SSC, BSF, CPCT Typing Practice";
  }, [isHindi]);

  useEffect(() => {
    setActiveSessionRunning(Boolean(startTime && !finished));
    return () => setActiveSessionRunning(false);
  }, [startTime, finished, setActiveSessionRunning]);

  const computeStats = useCallback(
    (input: string, full: string, start: number | null) => {
      const elapsedSec = start ? Math.max((Date.now() - start) / 1000, 1) : 0;
      if (isHindi) {
        const ev = evaluateHindiInput(full, input, elapsedSec);
        return {
          wpm: ev.grossWpm,
          grossWpm: ev.grossWpm,
          netWpm: ev.netWpm,
          cpm: ev.cpm,
          accuracy: ev.accuracy,
          errors: ev.errors,
          matraErrors: ev.matraErrors,
          words: Math.round(input.trim().split(/\s+/).filter(Boolean).length),
          minutes: elapsedSec / 60,
        };
      }

      let errors = 0;
      for (let i = 0; i < input.length; i++) {
        const u = input[i];
        const t = full[i];
        if (u !== t) errors++;
        void isSymbol;
        void isDigit;
      }
      const minutes = elapsedSec / 60;
      const words = input.trim().split(/\s+/).filter(Boolean).length;
      const wpm = minutes > 0 ? Math.round(words / minutes) : 0;
      const cpm = minutes > 0 ? Math.round(input.length / minutes) : 0;
      const accuracy = input.length ? Math.max(0, Math.round(((input.length - errors) / input.length) * 100)) : 100;
      return { wpm, grossWpm: wpm, netWpm: wpm, cpm, accuracy, errors, matraErrors: 0, words, minutes };
    },
    [isHindi]
  );

  const startFresh = useCallback(
    (opts?: { keepSession?: boolean }) => {
      // Scale initial passage to at least 100 words per minute of exam duration
      const targetWords = Math.max(100, duration * 100);
      let combined = "";
      let guard = 0;
      if (isHindi) {
        while (combined.trim().split(/\s+/).filter(Boolean).length < targetWords && guard < 30) {
          const p = getRandomHindiParagraph(hindiDifficulty, hindiExam);
          combined = combined ? `${combined} ${p.text}` : p.text;
          guard++;
        }
      } else {
        while (combined.trim().split(/\s+/).filter(Boolean).length < targetWords && guard < 30) {
          const p = getRandomParagraph(difficulty, exam === "any" ? undefined : exam);
          combined = combined ? `${combined} ${p.text}` : p.text;
          guard++;
        }
      }
      setText(combined);
      setUserInput("");
      setStartTime(null);
      setFinished(false);
      finishedRef.current = false;
      setFinalStats(null);
      setTimeLeft(examModeOn ? duration * 60 : null);
      if (!opts?.keepSession) setSessionCount(1);
      setTimeout(() => inputRef.current?.focus(), 50);
    },
    [isHindi, hindiDifficulty, hindiExam, difficulty, exam, examModeOn, duration]
  );

  useEffect(() => {
    startFresh();
  }, [startFresh]);

  // Auto-extend paragraph so user never runs out before timer ends
  useEffect(() => {
    if (finished || !text) return;
    if (text.length - userInput.length < APPEND_THRESHOLD) {
      if (isHindi) {
        const next = getRandomHindiParagraph(hindiDifficulty, hindiExam);
        setText((t) => t + " " + next.text);
      } else {
        const next = getRandomParagraph(difficulty, exam === "any" ? undefined : exam);
        setText((t) => t + " " + next.text);
      }
    }
  }, [userInput, text, finished, isHindi, hindiDifficulty, hindiExam, difficulty, exam]);

  const finishTest = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
    setActiveSessionRunning(false);
    const s = computeStats(userInput, text, startTime);
    setFinalStats(s);
    saveTestRecord({
      type: "exam",
      wpm: s.grossWpm,
      grossWpm: s.grossWpm,
      netWpm: s.netWpm,
      cpm: s.cpm,
      accuracy: s.accuracy,
      errors: s.errors,
      matraErrors: s.matraErrors,
      timeSpent: Math.round(s.minutes * 60),
      title: isHindi
        ? `Advanced Hindi ${hindiDifficulty.toUpperCase()} (${hindiExam.toUpperCase()} · ${layoutDef.shortName})`
        : `Advanced ${difficulty.toUpperCase()}${exam !== "any" ? " (" + exam.toUpperCase() + ")" : ""}`,
      language: isHindi ? "hi" : "en",
      layout: isHindi ? hindiConfig.layout : undefined,
      encoding: isHindi ? hindiConfig.encoding : undefined,
    });
  }, [computeStats, userInput, text, startTime, isHindi, hindiDifficulty, hindiExam, difficulty, exam, layoutDef.shortName, hindiConfig.layout, hindiConfig.encoding, setActiveSessionRunning]);

  useEffect(() => {
    if (!examModeOn || !startTime || finished) return;
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const left = duration * 60 - elapsed;
      if (left <= 0) {
        setTimeLeft(0);
        finishTest();
        clearInterval(id);
      } else {
        setTimeLeft(left);
      }
    }, 250);
    return () => clearInterval(id);
  }, [examModeOn, startTime, finished, duration, finishTest]);

  const applyValue = useCallback(
    (val: string) => {
      if (finished) return;
      if (noBackspace && val.length < userInput.length) return;
      if (!startTime && val.length > 0) setStartTime(Date.now());
      setUserInput(val);
    },
    [finished, noBackspace, userInput.length, startTime]
  );

  const hindiEngine = useHindiTypingInput({
    enabled: isHindi && !finished,
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: applyValue,
    disableBackspace: noBackspace,
    targetText: text,
    onKeyFeedback: (code) => {
      setActiveCode(code);
      setTimeout(() => setActiveCode(""), 180);
    },
  });

  const liveStats = computeStats(userInput, text, startTime);
  const nextHint = isHindi ? getNextKeyHint(hindiConfig.layout, text, userInput) : null;
  const targetGraphemes = isHindi ? segmentGraphemes(text) : [];
  const typedGraphemes = isHindi ? segmentGraphemes(userInput) : [];

  const fmtTime = (s: number | null) => {
    if (s === null) return "--:--";
    const m = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  };

  if (finished && finalStats) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SEO title="Advanced Exam Mode — SSC, BSF, CPCT Typing Practice" description="Advanced typing exam simulator with dynamic paragraphs for SSC, BSF, and Banking exams." keywords="advanced typing exam, ssc typing, bsf typing, banking typing" breadcrumbs={[{name:"Home",path:"/"},{name:"Advanced Exam",path:"/advanced-exam"}]} />
        <Navbar />
        <AdLayout>
          <main className="container mx-auto px-4 py-8 flex-1">
            <div className="max-w-3xl mx-auto">
              <Card className="border-2 border-primary/30 overflow-hidden">
                <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-600 text-white p-6 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-2" />
                  <h2 className="text-3xl font-bold">{isHindi ? "परीक्षा समाप्त!" : "Exam Complete!"}</h2>
                  <p className="opacity-90 mt-1">
                    {isHindi
                      ? `${hindiExam.toUpperCase()} · ${layoutDef.shortName} · ${hindiDifficulty.toUpperCase()}`
                      : `${difficulty.toUpperCase()} · Session #${sessionCount}`}
                  </p>
                </div>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="text-xs text-muted-foreground">{isHindi ? "नेट WPM" : "WPM"}</p>
                      <p className="text-3xl font-bold text-primary">{finalStats.netWpm}</p>
                    </div>
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="text-xs text-muted-foreground">{isHindi ? "सटीकता" : "Accuracy"}</p>
                      <p className="text-3xl font-bold text-success">{finalStats.accuracy}%</p>
                    </div>
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="text-xs text-muted-foreground">{isHindi ? "गलतियाँ" : "Errors"}</p>
                      <p className="text-3xl font-bold text-destructive">{finalStats.errors}</p>
                    </div>
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="text-xs text-muted-foreground">CPM</p>
                      <p className="text-3xl font-bold">{finalStats.cpm}</p>
                    </div>
                  </div>
                  {isHindi && (
                    <p className="text-sm text-center text-muted-foreground">
                      ग्रॉस WPM: <strong>{finalStats.grossWpm}</strong> · मात्रा त्रुटियाँ: <strong>{finalStats.matraErrors}</strong>
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 justify-center">
                    <Button variant="outline" onClick={() => startFresh({ keepSession: true })} className="gap-2">
                      <RotateCcw className="h-4 w-4" /> {isHindi ? "पुनः प्रयास" : "Retry"}
                    </Button>
                    <Button
                      onClick={() => {
                        setSessionCount((c) => c + 1);
                        startFresh({ keepSession: true });
                      }}
                      className="gap-2"
                    >
                      {isHindi ? "अगला पैराग्राफ" : "Next Exam"} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
          <Footer />
        </AdLayout>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO title="Advanced Exam Mode — SSC, BSF, CPCT Typing Practice" description="Advanced typing exam simulator with dynamic paragraphs for SSC, BSF, and Banking exams." keywords="advanced typing exam, ssc typing, bsf typing, banking typing" breadcrumbs={[{name:"Home",path:"/"},{name:"Advanced Exam",path:"/advanced-exam"}]} />
      <Navbar />
      <AdLayout>
        <main className="container mx-auto px-4 py-6 sm:py-8 flex-1 space-y-5">
          {/* Header Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                <Trophy className="h-7 w-7 text-primary" />
                {isHindi ? "उन्नत हिंदी परीक्षा मोड" : "Advanced Exam Mode"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isHindi
                  ? `CPCT, SSC, BSF, UPSSSC और न्यायिक परीक्षा अभ्यास — सक्रिय लेआउट: ${layoutDef.shortName}`
                  : "Exam-level typing simulator for SSC, BSF, CPCT & High Court"}
              </p>
            </div>
            {isHindi && (
              <div className="flex items-center gap-2">
                <Badge variant="default" className="gap-1">
                  <Keyboard className="h-3.5 w-3.5" /> {layoutDef.shortName}
                </Badge>
                <Badge variant="outline">{hindiConfig.encoding.toUpperCase()}</Badge>
              </div>
            )}
          </div>

          {/* Controls Card */}
          <Card>
            <CardContent className="p-4 flex flex-wrap items-center gap-4">
              {isHindi ? (
                <>
                  <Tabs value={hindiDifficulty} onValueChange={(v) => setHindiDifficulty(v as HindiDifficulty)}>
                    <TabsList>
                      <TabsTrigger value="easy">Easy</TabsTrigger>
                      <TabsTrigger value="medium">Medium</TabsTrigger>
                      <TabsTrigger value="hard">Hard</TabsTrigger>
                      <TabsTrigger value="extreme">Extreme</TabsTrigger>
                    </TabsList>
                  </Tabs>
                  <Select
                    value={hindiExam}
                    onValueChange={(v) => {
                      const tag = v as HindiExamTag | "any";
                      setHindiExam(tag);
                      const profile = HINDI_EXAM_PROFILES.find((p) => p.id === tag);
                      if (profile) {
                        setDuration(profile.durationMinutes);
                        setNoBackspace(profile.disableBackspace);
                      }
                    }}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Exam Profile" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">All Hindi Exams</SelectItem>
                      {HINDI_EXAM_PROFILES.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </>
              ) : (
                <>
                  <Tabs value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
                    <TabsList>
                      {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => (
                        <TabsTrigger key={d} value={d}>
                          {DIFFICULTY_META[d].label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  <Select value={exam} onValueChange={(v) => setExam(v as ExamTag | "any")}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">All Exams</SelectItem>
                      <SelectItem value="ssc">SSC</SelectItem>
                      <SelectItem value="bsf">BSF</SelectItem>
                      <SelectItem value="cpct">CPCT</SelectItem>
                    </SelectContent>
                  </Select>
                </>
              )}

              <Select value={String(duration)} onValueChange={(v) => setDuration(parseInt(v, 10))}>
                <SelectTrigger className="w-[110px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 5, 10, 15, 20].map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {m} min
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <Switch id="exam-timer" checked={examModeOn} onCheckedChange={setExamModeOn} />
                <Label htmlFor="exam-timer" className="text-xs">
                  {isHindi ? "टाइमर" : "Timed"}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="no-bs" checked={noBackspace} onCheckedChange={setNoBackspace} />
                <Label htmlFor="no-bs" className="text-xs">
                  {isHindi ? "बैकस्पेस बंद" : "No Backspace"}
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Live Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-3 text-center">
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Timer className="h-3.5 w-3.5" /> {isHindi ? "समय" : "Time"}
              </p>
              <p className="text-2xl font-bold text-primary">{fmtTime(timeLeft)}</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-xs text-muted-foreground">{isHindi ? "नेट WPM" : "WPM"}</p>
              <p className="text-2xl font-bold">{liveStats.netWpm}</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-xs text-muted-foreground">{isHindi ? "सटीकता" : "Accuracy"}</p>
              <p className="text-2xl font-bold text-success">{liveStats.accuracy}%</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-xs text-muted-foreground">{isHindi ? "गलतियाँ" : "Errors"}</p>
              <p className="text-2xl font-bold text-destructive">{liveStats.errors}</p>
            </Card>
          </div>

          <Progress value={Math.min(100, (userInput.length / Math.max(text.length, 1)) * 100)} className="h-2" />

          {/* Typing Area */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground flex justify-between">
                <span>
                  {isHindi ? "परीक्षा पैराग्राफ" : "Exam Passage"}
                </span>
                {isHindi && nextHint && (
                  <span>
                    अगली कुंजी: <strong className="text-primary font-mono">{nextHint.shift ? "Shift+" : ""}{nextHint.label}</strong> ({nextHint.displayChar})
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="text-lg sm:text-xl leading-relaxed select-none max-h-[240px] overflow-y-auto p-3 rounded-lg bg-muted/30"
                style={{ fontFamily: isHindi ? hindiFontFamily : undefined, lineHeight: isHindi ? 1.9 : 1.7 }}
              >
                {isHindi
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
                  : text.split("").map((ch, i) => (
                      <span
                        key={i}
                        className={
                          i < userInput.length
                            ? userInput[i] === ch
                              ? "text-success"
                              : "text-destructive bg-destructive/15"
                            : i === userInput.length
                              ? "bg-primary/20 underline"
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
                onKeyDown={(e) => {
                  if (finished) {
                    e.preventDefault();
                    return;
                  }
                  if (noBackspace && (e.key === "Backspace" || e.key === "Delete")) {
                    e.preventDefault();
                    return;
                  }
                  if (isHindi) hindiEngine.handleKeyDown(e);
                }}
                onChange={(e) => {
                  if (isHindi) hindiEngine.handleChange(e);
                  else applyValue(e.target.value);
                }}
                className="w-full p-4 text-lg sm:text-xl border-2 border-border rounded-lg focus:outline-none focus:border-primary resize-none bg-background"
                style={{ fontFamily: isHindi ? hindiFontFamily : undefined }}
                placeholder={
                  isHindi
                    ? `यहाँ ${layoutDef.shortName} लेआउट में टाइप करें...`
                    : "Start typing the exam passage..."
                }
                rows={4}
                autoFocus
                spellCheck={false}
              />

              <div className="flex justify-center gap-3">
                <Button variant="outline" onClick={() => startFresh({ keepSession: true })} className="gap-2">
                  <RotateCcw className="h-4 w-4" /> {isHindi ? "पुनः आरंभ" : "Restart"}
                </Button>
                <Button onClick={finishTest}>
                  {isHindi ? "परीक्षा सबमिट करें" : "Submit Exam"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {isHindi && hindiConfig.showVirtualKeyboard && (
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
                if (noBackspace && char === "BACKSPACE") return;
                hindiEngine.insertVirtualKey(char, code, inputRef.current);
                inputRef.current?.focus();
              }}
            />
          )}
        </main>
        <Footer />
      </AdLayout>
    </div>
  );
};

export default AdvancedExamMode;
