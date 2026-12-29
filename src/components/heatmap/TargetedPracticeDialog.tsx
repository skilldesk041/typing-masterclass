import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, Play, RotateCcw, Sparkles, TrendingUp } from "lucide-react";
import {
  AnalyticsLayout,
  TargetedPracticeMode,
  buildKeyStatsFromText,
  generateTargetedPracticeText,
  recordSessionTelemetry,
} from "@/lib/typingAnalytics";
import { saveTestRecord } from "@/lib/progressTracker";
import { useHindiTypingInput } from "@/lib/hindi";
import { useStudent } from "@/contexts/StudentContext";

interface TargetedPracticeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: "en" | "hi";
  layout: AnalyticsLayout;
  initialMode?: TargetedPracticeMode;
  initialTargetChars?: string[];
  previousAvgWpm: number;
  previousAvgAccuracy: number;
  previousErrorRate: number;
  isHindiUI: boolean;
  fontFamily?: string;
  onSessionSaved: () => void;
}

const PRACTICE_MODES: { id: TargetedPracticeMode; en: string; hi: string }[] = [
  { id: "mixed-weak", en: "Mixed Weak Keys", hi: "मिश्रित कमजोर कुंजियाँ" },
  { id: "single-key", en: "Single Key Drill", hi: "एकल कुंजी ड्रिल" },
  { id: "weak-finger", en: "Weak Finger Practice", hi: "कमजोर उंगली अभ्यास" },
  { id: "left-hand", en: "Left Hand Practice", hi: "बायाँ हाथ अभ्यास" },
  { id: "right-hand", en: "Right Hand Practice", hi: "दायाँ हाथ अभ्यास" },
  { id: "confused-pair", en: "Confused Key Pairs", hi: "भ्रमित कुंजी जोड़े" },
  { id: "home-row", en: "Home Row Practice", hi: "होम रो अभ्यास" },
  { id: "top-row", en: "Top Row Practice", hi: "टॉप रो अभ्यास" },
  { id: "bottom-row", en: "Bottom Row Practice", hi: "बॉटम रो अभ्यास" },
  { id: "numbers-symbols", en: "Numbers & Symbols", hi: "अंक और चिह्न" },
  { id: "hindi-matra", en: "Hindi Matra Practice", hi: "हिंदी मात्रा अभ्यास" },
];

const TargetedPracticeDialog: React.FC<TargetedPracticeDialogProps> = ({
  open,
  onOpenChange,
  language,
  layout,
  initialMode = "mixed-weak",
  initialTargetChars = [],
  previousAvgWpm,
  previousAvgAccuracy,
  previousErrorRate,
  isHindiUI,
  fontFamily,
  onSessionSaved,
}) => {
  const { profile } = useStudent();

  const [mode, setMode] = useState<TargetedPracticeMode>(initialMode);
  const [durationMin, setDurationMin] = useState<"1" | "2" | "5" | "10">("1");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [practiceType, setPracticeType] = useState<"characters" | "words" | "sentences" | "paragraphs">("words");

  const [stage, setStage] = useState<"setup" | "running" | "done">("setup");
  const [targetText, setTargetText] = useState("");
  const [typedText, setTypedText] = useState("");
  const [startTs, setStartTs] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(60);
  const [result, setResult] = useState<{
    wpm: number;
    accuracy: number;
    errorRate: number;
    durationSec: number;
    correct: number;
    incorrect: number;
  } | null>(null);

  const lastKeyTsRef = useRef<number>(0);
  const responseTimesRef = useRef<Record<number, number>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setStage("setup");
      setResult(null);
      setTypedText("");
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (stage !== "running" || !startTs) return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          finishSession(typedText);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, startTs]);

  const startExercise = () => {
    const mins = Number(durationMin);
    const wordsNeeded = Math.max(20, mins * (difficulty === "beginner" ? 25 : difficulty === "intermediate" ? 38 : 52));
    const generated = generateTargetedPracticeText({
      mode,
      language,
      difficulty,
      practiceType,
      targetChars: initialTargetChars,
      lengthWords: wordsNeeded,
    });
    setTargetText(generated);
    setTypedText("");
    setStartTs(null);
    setRemainingSec(mins * 60);
    responseTimesRef.current = {};
    lastKeyTsRef.current = 0;
    setResult(null);
    setStage("running");
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const finishSession = (finalTyped: string) => {
    const now = Date.now();
    const elapsedSec = startTs ? Math.max(1, Math.round((now - startTs) / 1000)) : 1;
    const built = buildKeyStatsFromText(targetText, finalTyped, layout, responseTimesRef.current);
    const wpm = Math.round((built.correctKeystrokes / 5) / (elapsedSec / 60));
    const accuracy =
      built.totalKeystrokes > 0
        ? Math.round((built.correctKeystrokes / built.totalKeystrokes) * 1000) / 10
        : 100;
    const errorRate =
      built.totalKeystrokes > 0
        ? Math.round((built.incorrectKeystrokes / built.totalKeystrokes) * 1000) / 10
        : 0;

    const sessionId = `targeted-${now}`;
    recordSessionTelemetry({
      id: sessionId,
      userId: profile?.uid || "guest",
      timestamp: now,
      language,
      layout,
      mode: "drill",
      durationSec: elapsedSec,
      wpm,
      accuracy,
      totalKeystrokes: built.totalKeystrokes,
      correctKeystrokes: built.correctKeystrokes,
      incorrectKeystrokes: built.incorrectKeystrokes,
      missingChars: built.missingChars,
      extraChars: built.extraChars,
      shiftErrors: built.shiftErrors,
      spaceErrors: built.spaceErrors,
      numberSymbolErrors: built.numberSymbolErrors,
      matraErrors: built.matraErrors,
      conjunctErrors: built.conjunctErrors,
      repeatedErrors: built.repeatedErrors,
      keyStats: built.keyStats,
      title: `Targeted Practice: ${mode}`,
    });

    saveTestRecord({
      type: "drill",
      wpm,
      accuracy: Math.round(accuracy),
      errors: built.incorrectKeystrokes,
      timeSpent: elapsedSec,
      title: `Targeted Practice (${mode})`,
      language,
      layout,
    });

    setResult({
      wpm,
      accuracy,
      errorRate,
      durationSec: elapsedSec,
      correct: built.correctKeystrokes,
      incorrect: built.incorrectKeystrokes,
    });
    setStage("done");
    onSessionSaved();
  };

  const handleValueChange = (val: string) => {
    if (stage !== "running") return;
    const now = Date.now();
    if (!startTs && val.length > 0) {
      setStartTs(now);
      lastKeyTsRef.current = now;
    } else if (val.length > typedText.length) {
      const idx = val.length - 1;
      const dt = lastKeyTsRef.current > 0 ? now - lastKeyTsRef.current : 0;
      if (dt > 10 && dt < 5000) {
        responseTimesRef.current[idx] = dt;
      }
      lastKeyTsRef.current = now;
    }

    if (val.length <= targetText.length) {
      setTypedText(val);
      if (val.length === targetText.length && targetText.length > 0) {
        finishSession(val);
      }
    }
  };

  const hindiEngine = useHindiTypingInput({
    enabled: language === "hi" && stage === "running",
    layoutId: layout === "qwerty" ? "inscript" : layout,
    value: typedText,
    onChange: handleValueChange,
    maxLength: targetText.length,
    targetText,
  });

  const liveProgress = useMemo(() => {
    if (!targetText.length) return 0;
    return Math.min(100, Math.round((typedText.length / targetText.length) * 100));
  }, [typedText.length, targetText.length]);

  const wpmDelta = result ? result.wpm - previousAvgWpm : 0;
  const accDelta = result ? Math.round((result.accuracy - previousAvgAccuracy) * 10) / 10 : 0;
  const errDelta = result ? Math.round((result.errorRate - previousErrorRate) * 10) / 10 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-primary" />
            {isHindiUI ? "लक्षित अभ्यास (Targeted Practice)" : "Targeted Practice"}
          </DialogTitle>
          <DialogDescription>
            {isHindiUI
              ? "आपकी कमजोर कुंजियों और उंगली प्रदर्शन के आधार पर व्यक्तिगत अभ्यास।"
              : "Personalized drill generated from your actual weak keys and finger assignments."}
          </DialogDescription>
        </DialogHeader>

        {stage === "setup" && (
          <div className="space-y-4 pt-2">
            {initialTargetChars.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap p-3 rounded-lg bg-primary/5 border border-primary/20">
                <span className="text-xs font-medium text-muted-foreground">
                  {isHindiUI ? "फोकस कुंजियाँ:" : "Focus keys:"}
                </span>
                {initialTargetChars.map((ch) => (
                  <Badge key={ch} style={{ fontFamily }}>
                    {ch === " " ? "Space" : ch}
                  </Badge>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {isHindiUI ? "अभ्यास मोड" : "Practice Mode"}
                </label>
                <Select value={mode} onValueChange={(v) => setMode(v as TargetedPracticeMode)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRACTICE_MODES.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {isHindiUI ? m.hi : m.en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {isHindiUI ? "अवधि" : "Duration"}
                </label>
                <Select value={durationMin} onValueChange={(v) => setDurationMin(v as "1" | "2" | "5" | "10")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{isHindiUI ? "1 मिनट" : "1 Minute"}</SelectItem>
                    <SelectItem value="2">{isHindiUI ? "2 मिनट" : "2 Minutes"}</SelectItem>
                    <SelectItem value="5">{isHindiUI ? "5 मिनट" : "5 Minutes"}</SelectItem>
                    <SelectItem value="10">{isHindiUI ? "10 मिनट" : "10 Minutes"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {isHindiUI ? "कठिनाई" : "Difficulty"}
                </label>
                <Select
                  value={difficulty}
                  onValueChange={(v) => setDifficulty(v as "beginner" | "intermediate" | "advanced")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">{isHindiUI ? "शुरुआती" : "Beginner"}</SelectItem>
                    <SelectItem value="intermediate">{isHindiUI ? "मध्यम" : "Intermediate"}</SelectItem>
                    <SelectItem value="advanced">{isHindiUI ? "उन्नत" : "Advanced"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {isHindiUI ? "अभ्यास प्रकार" : "Practice Type"}
                </label>
                <Select
                  value={practiceType}
                  onValueChange={(v) => setPracticeType(v as "characters" | "words" | "sentences" | "paragraphs")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="characters">{isHindiUI ? "अक्षर (Characters)" : "Characters"}</SelectItem>
                    <SelectItem value="words">{isHindiUI ? "शब्द (Words)" : "Words"}</SelectItem>
                    <SelectItem value="sentences">{isHindiUI ? "वाक्य (Sentences)" : "Sentences"}</SelectItem>
                    <SelectItem value="paragraphs">{isHindiUI ? "पैराग्राफ (Paragraphs)" : "Paragraphs"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {isHindiUI ? "रद्द करें" : "Cancel"}
              </Button>
              <Button onClick={startExercise} className="gap-2">
                <Play className="h-4 w-4" />
                {isHindiUI ? "अभ्यास शुरू करें" : "Start Practice"}
              </Button>
            </div>
          </div>
        )}

        {stage === "running" && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-muted-foreground">
                {typedText.length} / {targetText.length} {isHindiUI ? "अक्षर" : "chars"}
              </span>
              <Badge variant="outline" className="text-sm px-2.5">
                {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, "0")}
              </Badge>
            </div>

            <Progress value={liveProgress} className="h-2" />

            <div
              className="p-4 rounded-xl border bg-muted/30 text-xl sm:text-2xl leading-relaxed select-none max-h-[200px] overflow-y-auto"
              style={{ fontFamily, lineHeight: language === "hi" ? 2.0 : 1.75 }}
              onClick={() => inputRef.current?.focus()}
            >
              {Array.from(targetText).map((ch, idx) => {
                const ent = Array.from(typedText)[idx];
                let cls = "text-muted-foreground";
                if (ent !== undefined) {
                  cls =
                    ent === ch
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive bg-destructive/15 rounded-sm";
                } else if (idx === typedText.length) {
                  cls = "text-foreground underline decoration-primary decoration-2 underline-offset-4";
                }
                return (
                  <span key={idx} className={cls}>
                    {ch}
                  </span>
                );
              })}
            </div>

            <textarea
              ref={inputRef}
              value={typedText}
              onChange={
                language === "hi"
                  ? hindiEngine.handleChange
                  : (e) => handleValueChange(e.target.value)
              }
              onKeyDown={(e) => {
                if (language === "hi") hindiEngine.handleKeyDown(e);
              }}
              rows={3}
              spellCheck={false}
              autoFocus
              placeholder={isHindiUI ? "यहाँ टाइप करना शुरू करें..." : "Start typing here..."}
              style={{ fontFamily }}
              className="w-full p-3.5 text-lg rounded-xl border-2 border-border focus:border-primary focus:outline-none bg-background text-foreground resize-none"
            />

            <div className="flex justify-between">
              <Button variant="outline" size="sm" onClick={() => setStage("setup")}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                {isHindiUI ? "सेटिंग बदलें" : "Change Settings"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => finishSession(typedText)}>
                {isHindiUI ? "समाप्त करें व सहेजें" : "Finish & Save"}
              </Button>
            </div>
          </div>
        )}

        {stage === "done" && result && (
          <div className="space-y-4 pt-2">
            <div className="text-center py-2">
              <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-2" />
              <h3 className="text-xl font-bold text-foreground">
                {isHindiUI ? "अभ्यास पूरा हुआ! डेटा अपडेट हो गया।" : "Practice Complete! Heatmap Updated."}
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border p-3 text-center">
                <p className="text-xs text-muted-foreground">WPM</p>
                <p className="text-2xl font-bold text-foreground">{result.wpm}</p>
                {previousAvgWpm > 0 && (
                  <p className={`text-[11px] font-semibold mt-0.5 ${wpmDelta >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {wpmDelta >= 0 ? `+${wpmDelta}` : wpmDelta} vs avg
                  </p>
                )}
              </div>
              <div className="rounded-xl border p-3 text-center">
                <p className="text-xs text-muted-foreground">{isHindiUI ? "सटीकता" : "Accuracy"}</p>
                <p className="text-2xl font-bold text-primary">{result.accuracy}%</p>
                {previousAvgAccuracy > 0 && (
                  <p className={`text-[11px] font-semibold mt-0.5 ${accDelta >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {accDelta >= 0 ? `+${accDelta}%` : `${accDelta}%`} vs avg
                  </p>
                )}
              </div>
              <div className="rounded-xl border p-3 text-center">
                <p className="text-xs text-muted-foreground">{isHindiUI ? "गलती दर" : "Error Rate"}</p>
                <p className="text-2xl font-bold text-foreground">{result.errorRate}%</p>
                {previousErrorRate > 0 && (
                  <p className={`text-[11px] font-semibold mt-0.5 ${errDelta <= 0 ? "text-emerald-600" : "text-destructive"}`}>
                    {errDelta <= 0 ? `${errDelta}%` : `+${errDelta}%`} vs avg
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button variant="outline" onClick={() => setStage("setup")}>
                <TrendingUp className="h-4 w-4 mr-1.5" />
                {isHindiUI ? "एक और अभ्यास" : "Practice Again"}
              </Button>
              <Button onClick={() => onOpenChange(false)}>
                {isHindiUI ? "डैशबोर्ड देखें" : "View Updated Heatmap"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TargetedPracticeDialog;
