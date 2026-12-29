import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Keyboard,
  Layers,
  Puzzle,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useFont } from "@/contexts/FontContext";
import {
  getFontCssFamily,
  getLayoutDefinition,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";
import { saveTestRecord } from "@/lib/progressTracker";

type WordCategory = "all" | "matra" | "conjunct" | "half" | "rakar" | "exam";

interface HindiWordEntry {
  word: string;
  category: Exclude<WordCategory, "all">;
  difficulty: "मध्यम" | "कठिन" | "परीक्षा स्तर";
  meaning: string;
  tip: string;
  steps: { part: string; label: string; kind: "consonant" | "matra" | "halant" | "mark" | "vowel" }[];
}

const HALANT = "\u094D";
const MATRA_LABELS: Record<string, string> = {
  "\u093E": "ा (आ की मात्रा)",
  "\u093F": "ि (इ की मात्रा)",
  "\u0940": "ी (ई की मात्रा)",
  "\u0941": "ु (उ की मात्रा)",
  "\u0942": "ू (ऊ की मात्रा)",
  "\u0943": "ृ (ऋ की मात्रा)",
  "\u0947": "े (ए की मात्रा)",
  "\u0948": "ै (ऐ की मात्रा)",
  "\u094B": "ो (ओ की मात्रा)",
  "\u094C": "ौ (औ की मात्रा)",
};
const MARK_LABELS: Record<string, string> = {
  "\u0902": "अनुस्वार (ं)",
  "\u0901": "चंद्रबिंदु (ँ)",
  "\u0903": "विसर्ग (ः)",
  "\u093C": "नुक्ता (़)",
};
const VOWELS = new Set(["अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ए", "ऐ", "ओ", "औ"]);

function decomposeWord(word: string): HindiWordEntry["steps"] {
  const chars = Array.from(word);
  return chars.map((ch) => {
    if (ch === HALANT) {
      return { part: ch, label: "हलंत (्)", kind: "halant" };
    }
    if (MATRA_LABELS[ch]) {
      return { part: ch, label: MATRA_LABELS[ch], kind: "matra" };
    }
    if (MARK_LABELS[ch]) {
      return { part: ch, label: MARK_LABELS[ch], kind: "mark" };
    }
    if (VOWELS.has(ch)) {
      return { part: ch, label: "स्वर", kind: "vowel" };
    }
    return { part: ch, label: "व्यंजन", kind: "consonant" };
  });
}

const RAW_WORDS: {
  word: string;
  category: Exclude<WordCategory, "all">;
  difficulty: HindiWordEntry["difficulty"];
  meaning: string;
  tip: string;
}[] = [
  // Conjuncts (संयुक्ताक्षर)
  {
    word: "विज्ञान",
    category: "conjunct",
    difficulty: "मध्यम",
    meaning: "Science",
    tip: "ज्ञ बनाने के लिए पहले 'ज', फिर हलंत (्), फिर 'ञ' टाइप होता है।",
  },
  {
    word: "परीक्षा",
    category: "conjunct",
    difficulty: "मध्यम",
    meaning: "Examination",
    tip: "क्ष बनाने के लिए 'क + ् + ष' का संयोजन ध्यान से टाइप करें।",
  },
  {
    word: "स्वतंत्रता",
    category: "conjunct",
    difficulty: "कठिन",
    meaning: "Freedom / Independence",
    tip: "इसमें आधा 'स' (स् + व) और 'त्र' (त् + र) दोनों साथ आते हैं।",
  },
  {
    word: "आज्ञाकारी",
    category: "conjunct",
    difficulty: "मध्यम",
    meaning: "Obedient",
    tip: "आ + ज्ञ (ज्+ञ) + ा + क + ा + र + ी — मात्रा का क्रम सही रखें।",
  },
  {
    word: "श्रेष्ठता",
    category: "conjunct",
    difficulty: "कठिन",
    meaning: "Excellence",
    tip: "श्र (श्+र) और ष्ठ (ष्+ठ) दो लगातार संयुक्ताक्षर हैं।",
  },

  // Half letters / Halant (आधे अक्षर)
  {
    word: "स्वास्थ्य",
    category: "half",
    difficulty: "परीक्षा स्तर",
    meaning: "Health",
    tip: "यहाँ 3 आधे अक्षर हैं: स्, स् और थ्। हलंत लगाना न भूलें।",
  },
  {
    word: "महत्वपूर्ण",
    category: "half",
    difficulty: "कठिन",
    meaning: "Important",
    tip: "त्व (त्+व) और र्ण (र्+ण) को अलग-अलग तोड़कर अभ्यास करें।",
  },
  {
    word: "व्यक्तित्व",
    category: "half",
    difficulty: "परीक्षा स्तर",
    meaning: "Personality",
    tip: "व्य (व्+य), क्ति (क्+त+ि) और त्व (त्+व) — इ की मात्रा व्यंजन के बाद लगाएं।",
  },
  {
    word: "स्पष्टीकरण",
    category: "half",
    difficulty: "परीक्षा स्तर",
    meaning: "Clarification",
    tip: "स् + प और ष् + ट के साथ बड़ी 'ी' मात्रा पर ध्यान दें।",
  },
  {
    word: "व्यवस्था",
    category: "half",
    difficulty: "मध्यम",
    meaning: "System / Arrangement",
    tip: "व्+य और स्+थ — दोनों में हलंत के बाद अगला व्यंजन तुरंत टाइप करें।",
  },

  // Matras (मात्रा अभ्यास)
  {
    word: "संस्कृति",
    category: "matra",
    difficulty: "कठिन",
    meaning: "Culture",
    tip: "अनुस्वार (ं), आधा स (स्) और ऋ की मात्रा (ृ) का सही क्रम।",
  },
  {
    word: "दृष्टिकोण",
    category: "matra",
    difficulty: "परीक्षा स्तर",
    meaning: "Perspective",
    tip: "दृ (द्+ृ) और ष्टि (ष्+ट+ि) — छोटी इ मात्रा व्यंजन के बाद आती है।",
  },
  {
    word: "परिस्थितियाँ",
    category: "matra",
    difficulty: "परीक्षा स्तर",
    meaning: "Circumstances",
    tip: "तीन बार छोटी 'ि' मात्रा और अंत में चंद्रबिंदु (ँ) है।",
  },
  {
    word: "विद्यार्थी",
    category: "matra",
    difficulty: "कठिन",
    meaning: "Student",
    tip: "द्या (द्+्+य+ा) और र्थी (र्+थ+ी) — रेफ पहले टाइप होता है।",
  },
  {
    word: "आवश्यकता",
    category: "matra",
    difficulty: "मध्यम",
    meaning: "Requirement",
    tip: "श्य (श्+य) को साफ-साफ हलंत के साथ टाइप करें।",
  },

  // Ref & Rakar (रेफ व रकार)
  {
    word: "कार्यक्रम",
    category: "rakar",
    difficulty: "कठिन",
    meaning: "Program / Event",
    tip: "र्य में रेफ (र्+य) और क्र में रकार (क्+र) — दोनों 'र' के रूप हैं।",
  },
  {
    word: "प्रशासन",
    category: "rakar",
    difficulty: "मध्यम",
    meaning: "Administration",
    tip: "प्र (प्+र) की शुरुआत हलंत वाले प + र से होती है।",
  },
  {
    word: "राष्ट्रीय",
    category: "rakar",
    difficulty: "कठिन",
    meaning: "National",
    tip: "ष्ट्र (ष्+ट+्+र) में दो हलंत एक साथ आते हैं — धीमे और सटीक टाइप करें।",
  },
  {
    word: "परिवर्तन",
    category: "rakar",
    difficulty: "मध्यम",
    meaning: "Change / Transformation",
    tip: "र्त (र्+त) में 'र' हलंत के साथ 'त' से पहले टाइप होता है।",
  },
  {
    word: "प्रार्थना",
    category: "rakar",
    difficulty: "कठिन",
    meaning: "Prayer",
    tip: "प्रा (प्+र+ा) और र्थ (र्+थ) — दोनों को अलग समझकर टाइप करें।",
  },

  // Exam words (सरकारी / परीक्षा शब्द)
  {
    word: "अधिसूचना",
    category: "exam",
    difficulty: "परीक्षा स्तर",
    meaning: "Notification",
    tip: "अधि (ध+ि) और सू (स+ू) — छोटी इ व बड़ी ऊ का फर्क ध्यान रखें।",
  },
  {
    word: "प्रतिनिधि",
    category: "exam",
    difficulty: "परीक्षा स्तर",
    meaning: "Representative",
    tip: "प्र (प्+र) के बाद तीन बार छोटी 'ि' मात्रा लगातार आती है।",
  },
  {
    word: "कार्यवाही",
    category: "exam",
    difficulty: "कठिन",
    meaning: "Action / Proceeding",
    tip: "CPCT और सरकारी पत्र लेखन का सबसे आम शब्द।",
  },
  {
    word: "सुनिश्चित",
    category: "exam",
    difficulty: "परीक्षा स्तर",
    meaning: "Ensured / Confirmed",
    tip: "श्चि (श्+च+ि) में हलंत और मात्रा का क्रम सटीक रखें।",
  },
  {
    word: "अनुमोदन",
    category: "exam",
    difficulty: "मध्यम",
    meaning: "Approval",
    tip: "सरकारी कार्यालय के नोटशीट और आदेशों में बार-बार आने वाला शब्द।",
  },
];

const HINDI_WORDS: HindiWordEntry[] = RAW_WORDS.map((item) => ({
  ...item,
  steps: decomposeWord(item.word),
}));

const CATEGORIES: { id: WordCategory; label: string }[] = [
  { id: "all", label: "सभी शब्द" },
  { id: "conjunct", label: "संयुक्ताक्षर" },
  { id: "half", label: "आधे अक्षर / हलंत" },
  { id: "matra", label: "मात्रा अभ्यास" },
  { id: "rakar", label: "रेफ व रकार" },
  { id: "exam", label: "परीक्षा शब्द" },
];

const KIND_STYLES: Record<HindiWordEntry["steps"][number]["kind"], string> = {
  consonant: "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-500/30",
  vowel: "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/30",
  matra: "bg-violet-50 text-violet-900 border-violet-200 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-500/30",
  halant: "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-500/30",
  mark: "bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/30",
};

const HindiWordBuilder: React.FC = () => {
  const { hindiConfig } = useFont();
  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);

  const [category, setCategory] = useState<WordCategory>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [completedWords, setCompletedWords] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [wordDone, setWordDone] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const filteredWords = useMemo(() => {
    if (category === "all") return HINDI_WORDS;
    return HINDI_WORDS.filter((w) => w.category === category);
  }, [category]);

  const currentWord = filteredWords[selectedIndex] || filteredWords[0];
  const targetChars = useMemo(() => Array.from(currentWord.word), [currentWord.word]);
  const typedChars = useMemo(() => Array.from(userInput), [userInput]);
  const targetGraphemes = useMemo(() => segmentGraphemes(currentWord.word), [currentWord.word]);
  const typedGraphemes = useMemo(() => segmentGraphemes(userInput), [userInput]);

  useEffect(() => {
    setSelectedIndex(0);
    setUserInput("");
    setWordDone(false);
  }, [category]);

  useEffect(() => {
    setUserInput("");
    setWordDone(false);
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [selectedIndex, currentWord.word]);

  const handleValueChange = (nextVal: string) => {
    if (nextVal.length > currentWord.word.length + 2) return;
    setUserInput(nextVal);

    if (nextVal === currentWord.word && !wordDone) {
      setWordDone(true);
      setAttempts((a) => a + 1);
      setCorrectAttempts((c) => c + 1);
      setCompletedWords((prev) =>
        prev.includes(currentWord.word) ? prev : [...prev, currentWord.word]
      );
      saveTestRecord({
        type: "drill",
        wpm: Math.max(15, Math.round(currentWord.word.length * 4)),
        accuracy: 100,
        title: `Hindi Word Builder: ${currentWord.word}`,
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
    maxLength: currentWord.word.length + 2,
    targetText: currentWord.word,
  });

  const goPrev = () => {
    setSelectedIndex((idx) => (idx - 1 + filteredWords.length) % filteredWords.length);
  };

  const goNext = () => {
    setSelectedIndex((idx) => (idx + 1) % filteredWords.length);
  };

  const goRandom = () => {
    if (filteredWords.length <= 1) return;
    let next = selectedIndex;
    while (next === selectedIndex) {
      next = Math.floor(Math.random() * filteredWords.length);
    }
    setSelectedIndex(next);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center mb-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3">
          <Puzzle className="h-3.5 w-3.5" />
          <span>हिंदी वर्ड बिल्डर • सक्रिय लेआउट: {layoutDef.shortName}</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
          हिंदी वर्ड बिल्डर (Word Builder)
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          कठिन हिंदी शब्दों को तोड़कर (मात्रा, हलंत, संयुक्ताक्षर और रेफ) समझें और चरण-दर-चरण टाइपिंग अभ्यास करें।
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> पूर्ण शब्द
          </p>
          <p className="text-2xl font-bold text-foreground">
            {completedWords.length} / {HINDI_WORDS.length}
          </p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Target className="h-3.5 w-3.5 text-success" /> सटीकता
          </p>
          <p className="text-2xl font-bold text-primary">{accuracyPct}%</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Layers className="h-3.5 w-3.5 text-amber-500" /> इस शब्द के भाग
          </p>
          <p className="text-2xl font-bold text-foreground">{currentWord.steps.length}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
            <Keyboard className="h-3.5 w-3.5 text-indigo-500" /> लेआउट
          </p>
          <p className="text-lg font-bold text-foreground truncate">{layoutDef.shortName}</p>
        </Card>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.id}
            size="sm"
            variant={category === cat.id ? "default" : "outline"}
            onClick={() => setCategory(cat.id)}
            className="rounded-full shrink-0"
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {/* Main Builder Area */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5">
        {/* Left: Active Word Breakdown & Typing */}
        <Card className="p-6 space-y-5">
          {/* Word Meta Header */}
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="secondary">{currentWord.difficulty}</Badge>
                <span className="text-xs text-muted-foreground">
                  अर्थ: <strong className="text-foreground">{currentWord.meaning}</strong>
                </span>
              </div>
              <div
                className="text-4xl sm:text-5xl font-bold tracking-wide mt-2 select-none"
                style={{ fontFamily: hindiFontFamily, lineHeight: 1.5 }}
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

            <div className="flex items-center gap-1.5">
              <Button size="icon" variant="outline" onClick={goPrev} title="पिछला शब्द">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" onClick={goRandom} title="नया रैंडम शब्द">
                <Shuffle className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" onClick={goNext} title="अगला शब्द">
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Step-by-Step Breakdown Pills */}
          <div className="bg-muted/40 border border-border/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                शब्द का विच्छेदन (Step-by-Step Breakdown)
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

          {/* Learning Tip */}
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-foreground/90">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>टिप:</strong> {currentWord.tip}
            </p>
          </div>

          {/* Typing Box */}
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
              rows={2}
              spellCheck={false}
              placeholder={`यहाँ "${currentWord.word}" टाइप करें...`}
              style={{ fontFamily: hindiFontFamily }}
              className={`w-full p-4 text-2xl sm:text-3xl border-2 rounded-xl bg-background text-foreground focus:outline-none resize-none transition-colors ${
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
                    शाबाश! बिल्कुल सही टाइप किया। Enter या "अगला शब्द" दबाएं।
                  </span>
                ) : (
                  <span>
                    अक्षर: {typedChars.length} / {targetChars.length} • {layoutDef.shortName} मोड सक्रिय
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUserInput("");
                    setWordDone(false);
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
        </Card>

        {/* Right: Sample Words List */}
        <Card className="p-5 flex flex-col max-h-[600px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-foreground">सैंपल कठिन शब्द</h2>
            <Badge variant="outline">{filteredWords.length} शब्द</Badge>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            किसी भी शब्द पर क्लिक करके उसका विच्छेदन और अभ्यास देखें।
          </p>

          <div className="space-y-2 overflow-y-auto pr-1 flex-1">
            {filteredWords.map((item, idx) => {
              const isSelected = item.word === currentWord.word;
              const isCompleted = completedWords.includes(item.word);
              return (
                <button
                  key={item.word}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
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
                    <div className="text-[11px] text-muted-foreground">
                      {item.meaning} • {item.steps.length} भाग
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCompleted && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    <Badge variant="secondary" className="text-[10px]">
                      {item.difficulty}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default HindiWordBuilder;
