import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Keyboard, Lock, Sparkles } from "lucide-react";
import { useSearchParams, Link } from "react-router-dom";
import TestResult from "@/components/TestResult";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdLayout from "@/components/AdLayout";
import { saveTestRecord, markLessonComplete } from "@/lib/progressTracker";
import { trackMissedKeys } from "@/lib/missedKeysTracker";
import SEO from "@/components/SEO";
import { useStudent } from "@/contexts/StudentContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import VirtualHindiKeyboard from "@/components/hindi/VirtualHindiKeyboard";
import {
  evaluateHindiInput,
  getFontCssFamily,
  getLayoutDefinition,
  getNextKeyHint,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";

interface TestStats {
  wpm: number;
  cpm: number;
  accuracy: number;
  errors: number;
  timeSpent: number;
  matraErrors?: number;
  netWpm?: number;
}

const PracticeMode = () => {
  const [searchParams] = useSearchParams();
  const { isPremium, profile } = useStudent();
  const { isHindi } = useLanguage();
  const { hindiConfig, setVirtualKeyboardMode, setActiveSessionRunning } = useFont();

  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);
  const customLimit = isPremium ? 0 : profile ? 800 : 250;

  const mode = searchParams.get("mode") || "custom";
  const urlText = searchParams.get("text");
  const lessonTitle = searchParams.get("title");
  const lessonId = searchParams.get("lessonId");

  const [text, setText] = useState(urlText || "");
  const [customInput, setCustomInput] = useState("");
  const [userInput, setUserInput] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [activeCode, setActiveCode] = useState("");
  const [stats, setStats] = useState<TestStats>({
    wpm: 0,
    cpm: 0,
    accuracy: 100,
    errors: 0,
    timeSpent: 0,
  });

  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setActiveSessionRunning(Boolean(startTime && !isFinished));
    return () => setActiveSessionRunning(false);
  }, [startTime, isFinished, setActiveSessionRunning]);

  const handleFinish = useCallback(() => {
    setIsFinished(true);
    setActiveSessionRunning(false);
    trackMissedKeys(text, userInput);
    const elapsed = startTime ? Math.max(Math.round((Date.now() - startTime) / 1000), 1) : 1;

    if (isHindi) {
      const ev = evaluateHindiInput(text, userInput, elapsed);
      setStats({
        wpm: ev.netWpm,
        cpm: ev.cpm,
        accuracy: ev.accuracy,
        errors: ev.errors,
        matraErrors: ev.matraErrors,
        timeSpent: elapsed,
      });
      saveTestRecord({
        type: 'lesson',
        wpm: ev.grossWpm,
        grossWpm: ev.grossWpm,
        netWpm: ev.netWpm,
        cpm: ev.cpm,
        kpm: ev.kpm,
        accuracy: ev.accuracy,
        errors: ev.errors,
        matraErrors: ev.matraErrors,
        timeSpent: elapsed,
        title: lessonTitle || `Hindi Practice (${layoutDef.shortName})`,
        language: 'hi',
        layout: hindiConfig.layout,
        encoding: hindiConfig.encoding,
      });
    } else {
      saveTestRecord({
        type: 'lesson',
        wpm: stats.wpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        errors: stats.errors,
        timeSpent: elapsed,
        title: lessonTitle || 'Practice',
        language: 'en',
      });
    }

    if (lessonId) {
      markLessonComplete(lessonId);
    }
  }, [text, userInput, startTime, isHindi, lessonTitle, lessonId, stats, layoutDef.shortName, hindiConfig.layout, hindiConfig.encoding, setActiveSessionRunning]);

  useEffect(() => {
    if (userInput.length > 0 && !startTime) {
      setStartTime(Date.now());
    }
    if (userInput.length > 0 && startTime) {
      const elapsedSec = Math.max((Date.now() - startTime) / 1000, 1);
      if (isHindi) {
        const ev = evaluateHindiInput(text, userInput, elapsedSec);
        setStats({
          wpm: ev.netWpm,
          cpm: ev.cpm,
          accuracy: ev.accuracy,
          errors: ev.errors,
          matraErrors: ev.matraErrors,
          timeSpent: Math.round(elapsedSec),
        });
      } else {
        const timeElapsed = elapsedSec / 60;
        const wordsTyped = userInput.trim().split(/\s+/).filter(Boolean).length;
        const charsTyped = userInput.length;
        let errors = 0;
        for (let i = 0; i < userInput.length; i++) {
          if (userInput[i] !== text[i]) errors++;
        }
        const accuracy = userInput.length > 0
          ? Math.max(0, ((userInput.length - errors) / userInput.length) * 100)
          : 100;
        setStats({
          wpm: timeElapsed > 0 ? Math.round(wordsTyped / timeElapsed) : 0,
          cpm: timeElapsed > 0 ? Math.round(charsTyped / timeElapsed) : 0,
          accuracy: Math.round(accuracy),
          errors,
          timeSpent: Math.round(elapsedSec),
        });
      }
    }
  }, [userInput, startTime, isHindi, text]);

  const applyValue = useCallback(
    (value: string) => {
      if (!startTime && value.length > 0) setStartTime(Date.now());
      const bounded = value.length <= text.length ? value : value.slice(0, text.length);
      setUserInput(bounded);
      if (bounded.length === text.length && text.length > 0) {
        setTimeout(() => handleFinish(), 0);
      }
    },
    [startTime, text.length, handleFinish]
  );

  const hindiEngine = useHindiTypingInput({
    enabled: isHindi && Boolean(text),
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: applyValue,
    maxLength: text.length,
    targetText: text,
    onKeyFeedback: (code) => {
      setActiveCode(code);
      setTimeout(() => setActiveCode(""), 180);
    },
  });

  const handleRestart = () => {
    setUserInput("");
    setStartTime(null);
    setIsFinished(false);
    setStats({ wpm: 0, cpm: 0, accuracy: 100, errors: 0, timeSpent: 0 });
    hindiEngine.resetComposition();
    inputRef.current?.focus();
  };

  const handleStartCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const limited = customLimit > 0 ? trimmed.slice(0, customLimit) : trimmed;
    setText(limited);
    setCustomInput("");
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const nextHint = isHindi && text ? getNextKeyHint(hindiConfig.layout, text, userInput) : null;
  const targetGraphemes = isHindi ? segmentGraphemes(text) : [];
  const typedGraphemes = isHindi ? segmentGraphemes(userInput) : [];

  if (isFinished) {
    return <TestResult stats={stats} onRestart={handleRestart} duration={stats.timeSpent} />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO title="Typing Practice — Free Online Practice Sessions" description="Free typing practice sessions with random and custom paragraphs." keywords="typing practice, free typing practice" breadcrumbs={[{name:"Home",path:"/"},{name:"Practice",path:"/practice"}]} />
      <Navbar />
      <AdLayout>
        <main className="container mx-auto px-4 py-8 flex-1">
          {/* Custom Text Input */}
          {mode === "custom" && !text && (
            <Card className="max-w-3xl mx-auto p-6 sm:p-8 mb-8">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                {isHindi ? "अपना Text Paste करें" : "Paste Your Text"}
              </h2>
              <p className="text-muted-foreground mb-4">
                {isHindi
                  ? "आप जिस भी text पर practice करना चाहते हैं, उसे नीचे paste करें"
                  : "Paste any text you want to practice typing below"}
              </p>
              <Textarea
                value={customInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setCustomInput(customLimit > 0 ? v.slice(0, customLimit) : v);
                }}
                placeholder={isHindi ? "अपना text यहां paste करें..." : "Paste your text here..."}
                className="min-h-[200px] text-lg mb-2"
                style={{ fontFamily: isHindi ? hindiFontFamily : undefined }}
              />
              <div className="flex items-center justify-between mb-4 text-xs">
                <span className={`${customLimit > 0 && customInput.length >= customLimit ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
                  {customInput.length}{customLimit > 0 ? ` / ${customLimit}` : ''} characters
                  {customLimit > 0 && (
                    <span className="ml-2 inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {profile ? 'Basic limit' : 'Free limit'}
                    </span>
                  )}
                </span>
                {!isPremium && (
                  <Link to="/pricing" className="inline-flex items-center gap-1 text-primary hover:underline font-semibold">
                    <Sparkles className="h-3 w-3" /> Upgrade for unlimited
                  </Link>
                )}
              </div>
              <Button onClick={handleStartCustom} size="lg" className="w-full" disabled={!customInput.trim()}>
                {isHindi ? "अभ्यास शुरू करें" : "Start Practice"}
              </Button>
            </Card>
          )}

          {/* Practice Area */}
          {text && (
            <>
              {isHindi && (
                <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 mb-4 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <Keyboard className="h-4 w-4 text-primary" />
                    <span className="font-semibold">{lessonTitle || "हिंदी अभ्यास"}</span>
                    <Badge variant="default">{layoutDef.shortName}</Badge>
                  </div>
                  {nextHint && (
                    <span className="text-muted-foreground">
                      अगली कुंजी: <strong className="text-primary font-mono">{nextHint.shift ? 'Shift+' : ''}{nextHint.label}</strong> ({nextHint.displayChar})
                    </span>
                  )}
                </div>
              )}

              {/* Stats Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 max-w-5xl mx-auto">
                <Card className="p-3 sm:p-4 text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">WPM</p>
                  <p className="text-2xl font-bold text-foreground">{stats.wpm}</p>
                </Card>
                <Card className="p-3 sm:p-4 text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">CPM</p>
                  <p className="text-2xl font-bold text-foreground">{stats.cpm}</p>
                </Card>
                <Card className="p-3 sm:p-4 text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "सटीकता" : "Accuracy"}</p>
                  <p className="text-2xl font-bold text-success">{stats.accuracy}%</p>
                </Card>
                <Card className="p-3 sm:p-4 text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "गलतियाँ" : "Errors"}</p>
                  <p className="text-2xl font-bold text-destructive">{stats.errors}</p>
                </Card>
              </div>

              {/* Typing Area */}
              <Card className="max-w-5xl mx-auto p-4 sm:p-8 mb-5">
                <div
                  className="text-xl sm:text-2xl leading-relaxed mb-6 select-none"
                  style={{
                    fontFamily: isHindi ? hindiFontFamily : 'monospace',
                    lineHeight: isHindi ? 1.9 : 1.7,
                  }}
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
                    : text.split("").map((char, index) => (
                        <span
                          key={index}
                          className={
                            index >= userInput.length
                              ? "text-muted-foreground"
                              : userInput[index] === char
                                ? "text-success"
                                : "text-destructive bg-destructive/10"
                          }
                        >
                          {char}
                        </span>
                      ))}
                </div>

                <textarea
                  ref={inputRef}
                  value={userInput}
                  onKeyDown={isHindi ? hindiEngine.handleKeyDown : undefined}
                  onChange={isHindi ? hindiEngine.handleChange : (e) => applyValue(e.target.value)}
                  className="w-full p-4 text-xl border-2 border-border rounded-lg focus:outline-none focus:border-primary resize-none bg-background"
                  style={{ fontFamily: isHindi ? hindiFontFamily : 'monospace' }}
                  placeholder={isHindi ? `यहाँ ${layoutDef.shortName} में टाइप करें...` : "Type here..."}
                  rows={4}
                  autoFocus
                  spellCheck={false}
                />

                <div className="mt-4 text-center text-sm text-muted-foreground">
                  {isHindi
                    ? `${typedGraphemes.length} / ${targetGraphemes.length} अक्षर`
                    : `${userInput.length} / ${text.length} characters`}
                </div>
              </Card>

              {isHindi && hindiConfig.showVirtualKeyboard && (
                <div className="max-w-5xl mx-auto mb-5">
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
                </div>
              )}

              <div className="flex justify-center gap-4">
                <Button onClick={handleRestart} variant="outline" size="lg">
                  <RotateCcw className="h-5 w-5 mr-2" />
                  {isHindi ? "पुनः आरंभ" : "Restart"}
                </Button>
                <Button onClick={handleFinish} size="lg">
                  {isHindi ? "समाप्त करें" : "Finish"}
                </Button>
              </div>
            </>
          )}
        </main>
        <Footer />
      </AdLayout>
    </div>
  );
};

export default PracticeMode;
