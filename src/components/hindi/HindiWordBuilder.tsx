import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Layers,
  MessageSquareText,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Volume2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFont } from "@/contexts/FontContext";
import {
  FINGER_LABELS,
  findKeysForCharacter,
  getFontCssFamily,
  getLayoutDefinition,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";
import { saveTestRecord } from "@/lib/progressTracker";
import VirtualHindiKeyboard from "@/components/hindi/VirtualHindiKeyboard";
import {
  CONJUNCT_RECIPES,
  HINDI_WORDS,
  MATRA_REFERENCE,
  RAKAR_RULES,
  WORD_CATEGORIES,
  decomposeHindiWord,
  type HindiWordEntry,
  type StepKind,
  type WordCategory,
} from "@/components/hindi/hindiWordBank";

const COMPLETED_KEY = "tm_hindi_wb_completed_v1";
const BOOKMARK_KEY = "tm_hindi_wb_bookmarks_v1";

const KIND_STYLES: Record<StepKind, string> = {
  consonant: "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-500/30",
  vowel: "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/30",
  matra: "bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-500/30",
  halant: "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-500/30",
  mark: "bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/30",
};

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function speakHindi(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "hi-IN";
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful no-op on unsupported voices
  }
}

const HindiWordBuilder: React.FC = () => {
  const { hindiConfig } = useFont();
  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);

  const [category, setCategory] = useState<WordCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done" | "saved">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [practiceMode, setPracticeMode] = useState<"word" | "sentence">("word");
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customWordInput, setCustomWordInput] = useState("");
  const [customWordEntry, setCustomWordEntry] = useState<HindiWordEntry | null>(null);

  const [selectedWordText, setSelectedWordText] = useState<string>(HINDI_WORDS[0].word);
  const [userInput, setUserInput] = useState("");
  const [completedWords, setCompletedWords] = useState<string[]>(() => readStringArray(COMPLETED_KEY));
  const [bookmarkedWords, setBookmarkedWords] = useState<string[]>(() => readStringArray(BOOKMARK_KEY));
  const [attempts, setAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastWpm, setLastWpm] = useState<number | null>(null);
  const [wordDone, setWordDone] = useState(false);
  const startedAtRef = useRef<number | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HINDI_WORDS.filter((w) => {
      if (category !== "all" && w.category !== category) return false;
      if (statusFilter === "done" && !completedWords.includes(w.word)) return false;
      if (statusFilter === "pending" && completedWords.includes(w.word)) return false;
      if (statusFilter === "saved" && !bookmarkedWords.includes(w.word)) return false;
      if (q) {
        const hay = `${w.word} ${w.meaning} ${w.transliteration}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookmarkedWords, category, completedWords, searchQuery, statusFilter]);

  const currentWord = useMemo(() => {
    if (customWordEntry) return customWordEntry;
    return (
      HINDI_WORDS.find((w) => w.word === selectedWordText) ||
      filteredWords[0] ||
      HINDI_WORDS[0]
    );
  }, [customWordEntry, filteredWords, selectedWordText]);

  const activeTarget = practiceMode === "sentence" ? currentWord.exampleSentence : currentWord.word;
  const targetChars = useMemo(() => Array.from(activeTarget), [activeTarget]);
  const typedChars = useMemo(() => Array.from(userInput), [userInput]);
  const targetGraphemes = useMemo(() => segmentGraphemes(activeTarget), [activeTarget]);
  const typedGraphemes = useMemo(() => segmentGraphemes(userInput), [userInput]);

  // Reverse-lookup physical key hint for next character
  const nextChar = targetChars[typedChars.length] || "";
  const nextKeyHint = useMemo(() => {
    if (!nextChar || wordDone) return null;
    const hints = findKeysForCharacter(hindiConfig.layout, nextChar);
    return hints[0] || null;
  }, [hindiConfig.layout, nextChar, wordDone]);

  useEffect(() => {
    setUserInput("");
    setWordDone(false);
    startedAtRef.current = null;
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [currentWord.word, practiceMode]);

  useEffect(() => {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify(completedWords));
  }, [completedWords]);

  useEffect(() => {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarkedWords));
  }, [bookmarkedWords]);

  const selectWord = (word: string) => {
    setCustomWordEntry(null);
    setSelectedWordText(word);
  };

  const toggleBookmark = (word: string) => {
    setBookmarkedWords((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  };

  const handleCreateCustomWord = () => {
    const cleaned = customWordInput.trim();
    if (!cleaned) return;
    const entry: HindiWordEntry = {
      word: cleaned,
      category: "daily",
      difficulty: "मध्यम",
      meaning: "कस्टम शब्द (Custom Word)",
      transliteration: cleaned,
      exampleSentence: cleaned,
      tip: "आपने यह शब्द स्वयं जोड़ा है। हर अक्षर और हलंत का क्रम नीचे देखकर अभ्यास करें।",
      steps: decomposeHindiWord(cleaned),
    };
    setCustomWordEntry(entry);
    setPracticeMode("word");
    setShowCustomForm(false);
    setCustomWordInput("");
  };

  const handleValueChange = (nextVal: string) => {
    if (nextVal.length > activeTarget.length + 4) return;
    if (!startedAtRef.current && nextVal.length > 0) {
      startedAtRef.current = Date.now();
    }
    setUserInput(nextVal);

    if (nextVal === activeTarget && !wordDone) {
      setWordDone(true);
      const elapsedSec = startedAtRef.current
        ? Math.max(1, (Date.now() - startedAtRef.current) / 1000)
        : 3;
      const computedWpm = Math.max(
        5,
        Math.round((activeTarget.length / 5) / (elapsedSec / 60))
      );
      setLastWpm(computedWpm);
      setAttempts((a) => a + 1);
      setCorrectAttempts((c) => c + 1);
      setStreak((s) => s + 1);

      if (practiceMode === "word" && !customWordEntry) {
        setCompletedWords((prev) =>
          prev.includes(currentWord.word) ? prev : [...prev, currentWord.word]
        );
      }
      saveTestRecord({
        type: "drill",
        wpm: computedWpm,
        accuracy: 100,
        title: `Hindi Word Builder (${practiceMode}): ${currentWord.word}`,
        language: "hi",
        layout: hindiConfig.layout,
      });
    }
  };

  const hindiEngine = useHindiTypingInput({
    enabled: true,
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: handleValueChange,
    maxLength: activeTarget.length + 4,
    targetText: activeTarget,
  });

  const handleVirtualKey = (char: string) => {
    if (wordDone) return;
    handleValueChange(userInput + char);
    inputRef.current?.focus();
  };

  const activeIdx = filteredWords.findIndex((w) => w.word === currentWord.word);

  const goPrev = () => {
    if (filteredWords.length === 0) return;
    const prevIdx = activeIdx <= 0 ? filteredWords.length - 1 : activeIdx - 1;
    selectWord(filteredWords[prevIdx].word);
  };

  const goNext = () => {
    if (filteredWords.length === 0) return;
    const nextIdx = (activeIdx + 1) % filteredWords.length;
    selectWord(filteredWords[nextIdx].word);
  };

  const goRandom = () => {
    if (filteredWords.length <= 1) return;
    let next = activeIdx;
    while (next === activeIdx) {
      next = Math.floor(Math.random() * filteredWords.length);
    }
    selectWord(filteredWords[next].word);
  };

  const accuracyPct = attempts > 0 ? Math.round((correctAttempts / attempts) * 100) : 100;
  const stepProgress =
    targetChars.length > 0
      ? Math.min(
          100,
          Math.round(
            (targetChars.filter((ch, i) => typedChars[i] === ch).length / targetChars.length) * 100
          )
        )
      : 0;

  const isCurrentBookmarked = bookmarkedWords.includes(currentWord.word);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center mb-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3">
          <Puzzle className="h-3.5 w-3.5" />
          <span>ऑल-इन-वन हिंदी वर्ड बिल्डर • सक्रिय लेआउट: {layoutDef.shortName}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
          हिंदी वर्ड बिल्डर (Word Builder)
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          शब्द विच्छेदन, उदाहरण वाक्य, लाइव कीबोर्ड हिंट, संयुक्ताक्षर चार्ट, मात्रा गाइड और कस्टम शब्द — सब एक ही जगह।
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> पूर्ण शब्द
          </p>
          <p className="text-xl font-bold text-foreground">
            {completedWords.length} / {HINDI_WORDS.length}
          </p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Target className="h-3.5 w-3.5 text-emerald-500" /> सटीकता
          </p>
          <p className="text-xl font-bold text-primary">{accuracyPct}%</p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Zap className="h-3.5 w-3.5 text-amber-500" /> अंतिम गति
          </p>
          <p className="text-xl font-bold text-foreground">{lastWpm ? `${lastWpm} WPM` : "—"}</p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-[11px] text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Layers className="h-3.5 w-3.5 text-violet-500" /> लगातार सही
          </p>
          <p className="text-xl font-bold text-foreground">{streak}</p>
        </Card>
        <Card className="p-3.5 text-center col-span-2 sm:col-span-1">
          <p className="text-[11px] text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Keyboard className="h-3.5 w-3.5 text-indigo-500" /> लेआउट
          </p>
          <p className="text-base font-bold text-foreground truncate">{layoutDef.shortName}</p>
        </Card>
      </div>

      {/* Category Filter + Custom Word Button */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {WORD_CATEGORIES.map((cat) => (
            <Button
              key={cat.id}
              size="sm"
              variant={category === cat.id && !customWordEntry ? "default" : "outline"}
              onClick={() => {
                setCustomWordEntry(null);
                setCategory(cat.id);
              }}
              className="rounded-full shrink-0"
            >
              {cat.label}
            </Button>
          ))}
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => setShowCustomForm((v) => !v)}
          className="rounded-full shrink-0"
        >
          <Plus className="h-3.5 w-3.5 mr-1" />
          अपना शब्द जोड़ें
        </Button>
      </div>

      {/* Custom Word Creator Drawer */}
      {showCustomForm && (
        <Card className="p-4 border-primary/40 bg-primary/5">
          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <Input
              value={customWordInput}
              onChange={(e) => setCustomWordInput(e.target.value)}
              placeholder="यहाँ कोई भी हिंदी शब्द पेस्ट या टाइप करें (जैसे: संविधान, प्रौद्योगिकी)..."
              style={{ fontFamily: hindiFontFamily }}
              className="flex-1 bg-background text-lg"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateCustomWord();
              }}
            />
            <Button onClick={handleCreateCustomWord}>विच्छेदन और अभ्यास</Button>
            <Button variant="ghost" onClick={() => setShowCustomForm(false)}>
              बंद करें
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {["संविधान", "प्रौद्योगिकी", "अभिव्यक्ति", "कंप्यूटर", "न्यायालय"].map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setCustomWordInput(ex)}
                className="text-xs px-2.5 py-1 rounded-full border border-border bg-background hover:border-primary/50"
                style={{ fontFamily: hindiFontFamily }}
              >
                + {ex}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Main Builder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5">
        {/* Left: Active Practice Card */}
        <Card className="p-5 sm:p-6 space-y-5">
          {/* Meta Header + Controls */}
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <Badge variant="secondary">{currentWord.difficulty}</Badge>
                {customWordEntry && <Badge className="bg-violet-600 text-white">कस्टम</Badge>}
                <span className="text-xs text-muted-foreground">
                  अर्थ: <strong className="text-foreground">{currentWord.meaning}</strong>
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  ({currentWord.transliteration})
                </span>
              </div>

              <div
                className={`font-bold tracking-wide mt-2 select-none ${
                  practiceMode === "sentence" ? "text-2xl sm:text-3xl leading-relaxed" : "text-4xl sm:text-5xl leading-[1.5]"
                }`}
                style={{ fontFamily: hindiFontFamily }}
              >
                {targetGraphemes.map((g, idx) => {
                  let cls = "text-foreground";
                  if (idx < typedGraphemes.length) {
                    cls =
                      typedGraphemes[idx] === g
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive underline decoration-wavy";
                  }
                  return (
                    <span key={idx} className={cls}>
                      {g}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {canSpeak && (
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => speakHindi(activeTarget)}
                  title="उच्चारण सुनें"
                  aria-label="Listen pronunciation"
                >
                  <Volume2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="icon"
                variant={isCurrentBookmarked ? "default" : "outline"}
                onClick={() => toggleBookmark(currentWord.word)}
                title={isCurrentBookmarked ? "बुकमार्क हटाएँ" : "बुकमार्क करें"}
                aria-label="Bookmark word"
              >
                <Star className={`h-4 w-4 ${isCurrentBookmarked ? "fill-current" : ""}`} />
              </Button>
              <Button size="icon" variant="outline" onClick={goPrev} title="पिछला शब्द">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" onClick={goRandom} title="रैंडम शब्द">
                <Shuffle className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" onClick={goNext} title="अगला शब्द">
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Word vs Sentence Mode Switch + Example Sentence Preview */}
          <div className="flex items-center justify-between gap-2 flex-wrap rounded-xl border border-border/80 bg-muted/30 p-3">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquareText className="h-4 w-4 text-primary shrink-0" />
              <div className="text-xs min-w-0">
                <span className="font-semibold text-foreground">उदाहरण वाक्य: </span>
                <span
                  className="text-muted-foreground"
                  style={{ fontFamily: hindiFontFamily }}
                >
                  {currentWord.exampleSentence}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                size="sm"
                variant={practiceMode === "word" ? "default" : "ghost"}
                onClick={() => setPracticeMode("word")}
                className="h-7 text-xs px-2.5"
              >
                शब्द
              </Button>
              <Button
                size="sm"
                variant={practiceMode === "sentence" ? "default" : "ghost"}
                onClick={() => setPracticeMode("sentence")}
                className="h-7 text-xs px-2.5"
              >
                वाक्य अभ्यास
              </Button>
            </div>
          </div>

          {/* Breakdown Pills (shown in word mode) */}
          {practiceMode === "word" && (
            <div className="bg-muted/40 border border-border/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  शब्द का विच्छेदन ({currentWord.steps.length} भाग)
                </span>
                <span className="text-xs text-muted-foreground">{stepProgress}% पूर्ण</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentWord.steps.map((step, i) => {
                  const isTyped = i < typedChars.length;
                  const isCorrect = isTyped && typedChars[i] === step.part;
                  const isWrong = isTyped && typedChars[i] !== step.part;
                  const isCurrent = i === typedChars.length;

                  return (
                    <React.Fragment key={i}>
                      <div
                        className={`px-3 py-2 rounded-xl border text-center min-w-[58px] transition-all ${
                          isCorrect
                            ? "bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-500 dark:text-emerald-200 scale-[1.03]"
                            : isWrong
                              ? "bg-red-100 border-red-400 text-red-900 dark:bg-red-500/20 dark:border-red-500 dark:text-red-200"
                              : isCurrent
                                ? "ring-2 ring-primary ring-offset-1 " + KIND_STYLES[step.kind]
                                : KIND_STYLES[step.kind]
                        }`}
                      >
                        <div
                          className="text-2xl font-bold leading-tight"
                          style={{ fontFamily: hindiFontFamily }}
                        >
                          {step.kind === "matra" || step.kind === "halant" ? `◌${step.part}` : step.part}
                        </div>
                        <div className="text-[10px] font-medium opacity-80 mt-0.5 leading-tight">
                          {step.label}
                        </div>
                      </div>
                      {i < currentWord.steps.length - 1 && (
                        <span className="text-muted-foreground font-bold text-sm">+</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <Progress value={stepProgress} className="h-2" />
            </div>
          )}

          {/* Live Next-Key Hint + Tip */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-foreground/90">
              <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>टिप:</strong> {currentWord.tip}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs">
              <div>
                <p className="font-semibold text-foreground">अगली कुंजी ({layoutDef.shortName})</p>
                {nextKeyHint ? (
                  <p className="text-muted-foreground mt-0.5">
                    उंगली: {FINGER_LABELS[nextKeyHint.finger]}
                  </p>
                ) : (
                  <p className="text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">
                    {wordDone ? "पूर्ण हो गया!" : "जारी रखें"}
                  </p>
                )}
              </div>
              {nextKeyHint && (
                <div className="flex items-center gap-1 shrink-0">
                  {nextKeyHint.shift && (
                    <Badge variant="outline" className="font-mono text-[11px] bg-background">
                      Shift
                    </Badge>
                  )}
                  {nextKeyHint.altGr && (
                    <Badge variant="outline" className="font-mono text-[11px] bg-background">
                      AltGr
                    </Badge>
                  )}
                  <Badge className="font-mono text-sm px-2.5 py-1">
                    {nextKeyHint.label}
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* Typing Input */}
          <div className="space-y-3">
            <textarea
              ref={inputRef}
              value={userInput}
              onChange={hindiEngine.handleChange}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (wordDone) goNext();
                  return;
                }
                hindiEngine.handleKeyDown(e);
              }}
              rows={practiceMode === "sentence" ? 3 : 2}
              spellCheck={false}
              placeholder={`यहाँ "${activeTarget}" टाइप करें...`}
              style={{ fontFamily: hindiFontFamily }}
              className={`w-full p-4 text-xl sm:text-2xl border-2 rounded-xl bg-background text-foreground focus:outline-none resize-none transition-colors ${
                wordDone
                  ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-500/10"
                  : "border-border focus:border-primary"
              }`}
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs text-muted-foreground">
                {wordDone ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" />
                    शाबाश! बिल्कुल सही टाइप किया{lastWpm ? ` (${lastWpm} WPM)` : ""}। Enter दबाएँ।
                  </span>
                ) : (
                  <span>
                    अक्षर: {typedChars.length} / {targetChars.length} • {layoutDef.shortName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowKeyboard((s) => !s)}
                >
                  {showKeyboard ? <EyeOff className="h-3.5 w-3.5 mr-1.5" /> : <Eye className="h-3.5 w-3.5 mr-1.5" />}
                  {showKeyboard ? "कीबोर्ड छुपाएँ" : "कीबोर्ड दिखाएँ"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUserInput("");
                    setWordDone(false);
                    startedAtRef.current = null;
                    inputRef.current?.focus();
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  फिर से
                </Button>
                <Button size="sm" onClick={goNext}>
                  अगला शब्द
                  <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* Embedded Virtual Hindi Keyboard */}
          {showKeyboard && (
            <div className="pt-2 border-t border-border/70">
              <VirtualHindiKeyboard
                layoutId={hindiConfig.layout}
                fontId={hindiConfig.fontId}
                nextKeyCode={nextKeyHint?.code}
                nextKeyShift={nextKeyHint?.shift}
                nextKeyAltGr={nextKeyHint?.altGr}
                onKeyPress={handleVirtualKey}
                compact
                showControls={false}
              />
            </div>
          )}
        </Card>

        {/* Right: Searchable Word Bank */}
        <Card className="p-4 sm:p-5 flex flex-col max-h-[760px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-foreground">शब्द संग्रह (Word Bank)</h2>
            <Badge variant="outline">{filteredWords.length} शब्द</Badge>
          </div>

          <div className="relative mb-2.5">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="शब्द या अर्थ खोजें..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          <div className="flex gap-1 mb-3 flex-wrap">
            {(
              [
                { id: "all", label: "सभी" },
                { id: "pending", label: "बाकी" },
                { id: "done", label: "पूर्ण" },
                { id: "saved", label: "★ सेव" },
              ] as const
            ).map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={statusFilter === f.id ? "default" : "outline"}
                onClick={() => setStatusFilter(f.id)}
                className="h-7 px-2.5 text-[11px] rounded-full"
              >
                {f.label}
              </Button>
            ))}
          </div>

          <div className="space-y-2 overflow-y-auto pr-1 flex-1">
            {filteredWords.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                कोई शब्द नहीं मिला। फ़िल्टर बदलकर देखें।
              </p>
            ) : (
              filteredWords.map((item) => {
                const isSelected = !customWordEntry && item.word === currentWord.word;
                const isCompleted = completedWords.includes(item.word);
                const isSaved = bookmarkedWords.includes(item.word);
                return (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => selectWord(item.word)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? "border-primary bg-primary/10"
                        : isCompleted
                          ? "border-emerald-300/70 bg-emerald-50/40 dark:bg-emerald-500/10"
                          : "border-border/80 hover:border-primary/40 hover:bg-muted/40"
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className="text-lg font-bold text-foreground truncate"
                        style={{ fontFamily: hindiFontFamily }}
                      >
                        {item.word}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {item.meaning} • {item.steps.length} भाग
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSaved && <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />}
                      {isCompleted && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      <Badge variant="secondary" className="text-[10px]">
                        {item.difficulty}
                      </Badge>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* All-in-One Quick Reference Tabs */}
      <Card className="p-5">
        <Tabs defaultValue="conjuncts" className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              त्वरित संदर्भ गाइड (कहीं और जाने की ज़रूरत नहीं)
            </h2>
            <TabsList className="h-auto flex-wrap">
              <TabsTrigger value="conjuncts" className="text-xs">संयुक्ताक्षर चार्ट</TabsTrigger>
              <TabsTrigger value="matras" className="text-xs">मात्रा चार्ट</TabsTrigger>
              <TabsTrigger value="rakar" className="text-xs">रेफ व रकार नियम</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="conjuncts">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {CONJUNCT_RECIPES.map((r) => (
                <button
                  key={r.result}
                  type="button"
                  onClick={() => {
                    selectWord(r.exampleWord);
                    setPracticeMode("word");
                  }}
                  className="text-left p-3 rounded-xl border border-border hover:border-primary/60 hover:bg-primary/5 transition-all"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-foreground" style={{ fontFamily: hindiFontFamily }}>
                      {r.result}
                    </span>
                    <span className="text-[10px] text-primary font-medium">अभ्यास →</span>
                  </div>
                  <p className="text-xs font-mono text-muted-foreground mt-1">{r.formula}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">उदा: {r.exampleWord}</p>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="matras">
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2.5">
              {MATRA_REFERENCE.map((m) => (
                <button
                  key={m.symbol}
                  type="button"
                  onClick={() => {
                    selectWord(m.exampleWord);
                    setPracticeMode("word");
                  }}
                  className="text-center p-2.5 rounded-xl border border-border hover:border-primary/60 hover:bg-primary/5 transition-all"
                >
                  <div className="text-2xl font-bold text-primary" style={{ fontFamily: hindiFontFamily }}>
                    {m.display}
                  </div>
                  <div className="text-xs font-semibold text-foreground">{m.sampleSyllable}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{m.name}</div>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="rakar">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {RAKAR_RULES.map((rule) => (
                <div key={rule.title} className="rounded-xl border border-border p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-foreground">{rule.title}</h3>
                    <Badge variant="outline" style={{ fontFamily: hindiFontFamily }}>
                      {rule.display}
                    </Badge>
                  </div>
                  <p className="text-xs font-mono bg-muted/50 px-2 py-1 rounded text-foreground">
                    {rule.pattern}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{rule.rule}</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full h-8 text-xs"
                    onClick={() => {
                      selectWord(rule.exampleWord);
                      setPracticeMode("word");
                    }}
                  >
                    उदाहरण अभ्यास करें: {rule.exampleWord}
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

export default HindiWordBuilder;
