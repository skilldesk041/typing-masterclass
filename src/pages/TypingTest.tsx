import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Keyboard } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import TestResult from "@/components/TestResult";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdBanner from "@/components/AdBanner";
import AdLayout from "@/components/AdLayout";
import { saveTestRecord } from "@/lib/progressTracker";
import { trackMissedKeys } from "@/lib/missedKeysTracker";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { useTypingSettings, getCaretClassName, getHighlightClassName } from "@/hooks/useTypingSettings";
import { soundManager } from "@/lib/soundManager";
import SEO from "@/components/SEO";
import VirtualHindiKeyboard from "@/components/hindi/VirtualHindiKeyboard";
import {
  evaluateHindiInput,
  getFontCssFamily,
  getLayoutDefinition,
  getNextKeyHint,
  segmentGraphemes,
  useHindiTypingInput,
} from "@/lib/hindi";

const englishParagraphs = [
  "The quick brown fox jumps over the lazy dog. Programming is the art of telling another human what one wants the computer to do. Practice makes perfect when it comes to typing speed and accuracy. Every keystroke matters in the digital age where communication happens at the speed of light. The ability to type quickly and accurately is a fundamental skill that opens doors to countless opportunities in the modern workplace.",
  "Technology has transformed the way we communicate and work. Every keystroke matters in the digital age. Learning to type efficiently can significantly improve productivity and reduce strain. In today's fast-paced world, the ability to express thoughts quickly through a keyboard is invaluable. From writing emails to coding software, typing is an essential skill that touches every aspect of professional life.",
  "Consistent practice is the key to mastering touch typing. Focus on accuracy first, then gradually build up your speed. Remember to maintain proper posture while typing for better results. The journey from hunt-and-peck typing to fluid touch typing requires dedication and patience. Set aside time each day to practice, and you will see remarkable improvement in just a few weeks.",
  "The internet has revolutionized how we access information and connect with people around the world. Search engines process billions of queries every day, helping users find exactly what they need in seconds. Social media platforms have created new ways for people to share experiences and build communities across geographical boundaries.",
];

const hindiParagraphs = [
  "भारत एक महान देश है जहां विविधता में एकता है। यहां अनेक भाषाएं, धर्म और संस्कृतियां मिलकर एक सुंदर समाज का निर्माण करती हैं। प्राचीन काल से ही भारत ज्ञान और विज्ञान का केंद्र रहा है। यहां के महान विद्वानों ने गणित, खगोल विज्ञान और चिकित्सा के क्षेत्र में अमूल्य योगदान दिया है।",
  "शिक्षा जीवन का सबसे महत्वपूर्ण भाग है। यह हमें सही और गलत में अंतर करना सिखाती है। शिक्षा के माध्यम से हम अपने जीवन को बेहतर बना सकते हैं और समाज में सकारात्मक बदलाव ला सकते हैं। एक शिक्षित व्यक्ति न केवल अपना बल्कि पूरे समाज का विकास करता है।",
  "प्रौद्योगिकी ने हमारे जीवन को बहुत आसान बना दिया है। आज हम इंटरनेट के माध्यम से दुनिया के किसी भी कोने से जुड़ सकते हैं। मोबाइल फोन और कंप्यूटर ने संचार और कार्य करने के तरीके को पूरी तरह बदल दिया है। डिजिटल तकनीक ने शिक्षा, स्वास्थ्य और व्यापार के क्षेत्र में क्रांति ला दी है।",
  "स्वास्थ्य ही सबसे बड़ा धन है। नियमित व्यायाम, संतुलित आहार और पर्याप्त नींद अच्छे स्वास्थ्य की कुंजी हैं। आधुनिक जीवनशैली में हमें अपने शरीर और मन दोनों का ध्यान रखना बहुत जरूरी है। योग और ध्यान मानसिक शांति और शारीरिक स्वास्थ्य दोनों के लिए अत्यंत लाभदायक हैं।",
  "पर्यावरण की रक्षा करना हमारा कर्तव्य है। बढ़ते प्रदूषण और जलवायु परिवर्तन ने पूरी दुनिया को चिंतित कर दिया है। पेड़ लगाना, जल संरक्षण करना और प्लास्टिक का उपयोग कम करना कुछ ऐसे कदम हैं जो हम सब उठा सकते हैं। प्रकृति हमारी धरोहर है और इसे आने वाली पीढ़ियों के लिए सुरक्षित रखना हमारी जिम्मेदारी है।",
];

interface TestStats {
  wpm: number;
  cpm: number;
  accuracy: number;
  errors: number;
  timeSpent: number;
  matraErrors?: number;
  netWpm?: number;
  kpm?: number;
}

const TypingTest = () => {
  const [searchParams] = useSearchParams();
  const { isHindi } = useLanguage();
  const { hindiConfig, setVirtualKeyboardMode, setActiveSessionRunning } = useFont();
  const typingSettings = useTypingSettings();
  const duration = parseInt(searchParams.get("duration") || "60", 10);

  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);

  const generateText = useCallback(() => {
    const paragraphs = isHindi ? hindiParagraphs : englishParagraphs;
    if (duration >= 300) {
      const shuffled = [...paragraphs].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, 3).join(' ');
    } else if (duration >= 120) {
      const shuffled = [...paragraphs].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, 2).join(' ');
    }
    return paragraphs[Math.floor(Math.random() * paragraphs.length)];
  }, [isHindi, duration]);

  const [text, setText] = useState(() => generateText());
  const [userInput, setUserInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isStarted, setIsStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [activeCode, setActiveCode] = useState("");
  const [lastFeedback, setLastFeedback] = useState<{ code: string; correct: boolean } | null>(null);
  const [stats, setStats] = useState<TestStats>({
    wpm: 0, cpm: 0, accuracy: 100, errors: 0, timeSpent: 0,
  });

  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Switch paragraph immediately when language changes
  useEffect(() => {
    setText(generateText());
    setUserInput("");
    setTimeLeft(duration);
    setIsStarted(false);
    setIsFinished(false);
    setStats({ wpm: 0, cpm: 0, accuracy: 100, errors: 0, timeSpent: 0 });
  }, [isHindi, duration, generateText]);

  useEffect(() => {
    setActiveSessionRunning(isStarted && !isFinished);
    return () => setActiveSessionRunning(false);
  }, [isStarted, isFinished, setActiveSessionRunning]);

  const handleFinish = useCallback(() => {
    setIsFinished(true);
    setActiveSessionRunning(false);
    trackMissedKeys(text, userInput);
    const elapsed = Math.max(duration - timeLeft, 1);

    if (isHindi) {
      const ev = evaluateHindiInput(text, userInput, elapsed);
      saveTestRecord({
        type: 'test',
        wpm: ev.grossWpm,
        grossWpm: ev.grossWpm,
        netWpm: ev.netWpm,
        cpm: ev.cpm,
        kpm: ev.kpm,
        accuracy: ev.accuracy,
        errors: ev.errors,
        matraErrors: ev.matraErrors,
        correctEntries: ev.correctEntries,
        incorrectEntries: ev.incorrectEntries,
        missingEntries: ev.missingEntries,
        extraEntries: ev.extraEntries,
        timeSpent: elapsed,
        title: `${duration}s Hindi Test (${layoutDef.shortName})`,
        language: 'hi',
        layout: hindiConfig.layout,
        encoding: hindiConfig.encoding,
      });
    } else {
      saveTestRecord({
        type: 'test',
        wpm: stats.wpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        errors: stats.errors,
        timeSpent: elapsed,
        title: `${duration}s Typing Test`,
        language: 'en',
      });
    }
  }, [text, userInput, duration, timeLeft, isHindi, stats, layoutDef.shortName, hindiConfig.layout, hindiConfig.encoding, setActiveSessionRunning]);

  useEffect(() => {
    if (isStarted && timeLeft > 0 && !isFinished) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && isStarted && !isFinished) {
      handleFinish();
    }
  }, [isStarted, timeLeft, isFinished, handleFinish]);

  useEffect(() => {
    if (isStarted && !isFinished) {
      const elapsed = duration - timeLeft;
      if (isHindi) {
        const ev = evaluateHindiInput(text, userInput, Math.max(elapsed, 1));
        setStats({
          wpm: ev.grossWpm,
          netWpm: ev.netWpm,
          cpm: ev.cpm,
          kpm: ev.kpm,
          accuracy: ev.accuracy,
          errors: ev.errors,
          matraErrors: ev.matraErrors,
          timeSpent: elapsed,
        });
      } else {
        const timeElapsed = elapsed / 60;
        const wordsTyped = userInput.trim().split(/\s+/).filter((w) => w).length;
        const charsTyped = userInput.length;
        let errors = 0;
        for (let i = 0; i < userInput.length; i++) {
          if (userInput[i] !== text[i]) errors++;
        }
        const accuracy = userInput.length > 0
          ? Math.max(0, ((userInput.length - errors) / userInput.length) * 100) : 100;
        setStats({
          wpm: timeElapsed > 0 ? Math.round(wordsTyped / timeElapsed) : 0,
          cpm: timeElapsed > 0 ? Math.round(charsTyped / timeElapsed) : 0,
          accuracy: Math.round(accuracy),
          errors,
          timeSpent: elapsed,
        });
      }
    }
  }, [userInput, timeLeft, isStarted, isFinished, duration, isHindi, text]);

  const applyValue = useCallback(
    (nextVal: string) => {
      if (!isStarted && nextVal.length > 0) setIsStarted(true);
      setUserInput(nextVal);
      if (nextVal.length >= text.length && text.length > 0) {
        setTimeout(() => handleFinish(), 0);
      }
    },
    [isStarted, text.length, handleFinish]
  );

  const hindiEngine = useHindiTypingInput({
    enabled: isHindi,
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: applyValue,
    maxLength: text.length + 10,
    stopOnError: typingSettings.stopOnError,
    targetText: text,
    onKeyFeedback: (code, _char, isCorrect) => {
      setActiveCode(code);
      if (isCorrect === false) soundManager.playError();
      else soundManager.playKeyPress();
      if (isCorrect !== undefined) {
        setLastFeedback({ code, correct: isCorrect });
      }
      setTimeout(() => setActiveCode(""), 180);
    },
  });

  const handleEnglishChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (!isStarted) setIsStarted(true);
    if (typingSettings.stopOnError && value.length > userInput.length) {
      const lastIndex = value.length - 1;
      if (value[lastIndex] !== text[lastIndex]) { soundManager.playError(); return; }
    }
    if (value.length > userInput.length) {
      const lastChar = value[value.length - 1];
      if (lastChar === text[value.length - 1]) soundManager.playKeyPress();
      else soundManager.playError();
    }
    if (value.length <= text.length) setUserInput(value);
    if (value.length === text.length) handleFinish();
  };

  const handleRestart = () => {
    setText(generateText());
    setUserInput("");
    setTimeLeft(duration);
    setIsStarted(false);
    setIsFinished(false);
    setStats({ wpm: 0, cpm: 0, accuracy: 100, errors: 0, timeSpent: 0 });
    hindiEngine.resetComposition();
    inputRef.current?.focus();
  };

  const currentIndex = userInput.length;
  const nextHint = isHindi ? getNextKeyHint(hindiConfig.layout, text, userInput) : null;

  const targetGraphemes = isHindi ? segmentGraphemes(text) : [];
  const typedGraphemes = isHindi ? segmentGraphemes(userInput) : [];

  if (isFinished) {
    return <TestResult stats={stats} onRestart={handleRestart} duration={duration} />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO title="Typing Speed Test Online — Free WPM & Accuracy Test" description="Take a free typing speed test online. Measure WPM, accuracy and improve with real-time feedback. English & Hindi support." keywords="typing test, typing speed test, wpm test online, free typing test" breadcrumbs={[{name:"Home",path:"/"},{name:"Typing Test",path:"/typing-test"}]} />
      <Navbar />
      <AdLayout showSidebar={true} showHeader={true}>
      <main className="container mx-auto px-4 py-6 sm:py-8 flex-1">
        {/* Active Hindi Layout Indicator */}
        {isHindi && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 flex-wrap">
              <Keyboard className="h-4 w-4 text-primary" />
              <span className="font-semibold">हिंदी मोड सक्रिय:</span>
              <Badge variant="default">{layoutDef.shortName}</Badge>
              <Badge variant="outline">{hindiConfig.encoding.toUpperCase()}</Badge>
            </div>
            {nextHint && (
              <span className="text-muted-foreground">
                अगली कुंजी: <strong className="text-primary font-mono">{nextHint.shift ? 'Shift+' : ''}{nextHint.label}</strong> ({nextHint.displayChar})
              </span>
            )}
          </div>
        )}

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 mb-6">
          <Card className="p-3 sm:p-4 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "शेष समय" : "Time Left"}</p>
            <p className="text-xl sm:text-2xl font-bold text-primary">{timeLeft}s</p>
          </Card>
          <Card className="p-3 sm:p-4 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "नेट WPM" : "WPM"}</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">{isHindi ? (stats.netWpm ?? stats.wpm) : stats.wpm}</p>
          </Card>
          <Card className="p-3 sm:p-4 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">CPM</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground">{stats.cpm}</p>
          </Card>
          <Card className="p-3 sm:p-4 text-center">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "सटीकता" : "Accuracy"}</p>
            <p className="text-xl sm:text-2xl font-bold text-success">{stats.accuracy}%</p>
          </Card>
          <Card className="p-3 sm:p-4 text-center col-span-2 md:col-span-1">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">{isHindi ? "गलतियाँ" : "Errors"}</p>
            <p className="text-xl sm:text-2xl font-bold text-destructive">
              {stats.errors}
              {isHindi && (stats.matraErrors ?? 0) > 0 && (
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  (मात्रा: {stats.matraErrors})
                </span>
              )}
            </p>
          </Card>
        </div>

        {/* Progress Bar */}
        <div className="mb-5">
          <Progress value={Math.min(100, (userInput.length / Math.max(text.length, 1)) * 100)} className="h-2" />
          <p className="text-xs sm:text-sm text-muted-foreground text-center mt-2">
            {isHindi
              ? `${typedGraphemes.length} / ${targetGraphemes.length} अक्षर`
              : `${userInput.length} / ${text.length} characters`}
          </p>
        </div>

        {/* Typing Area */}
        <Card className="p-4 sm:p-8 mb-5">
          <div
            className="text-xl sm:text-2xl leading-relaxed mb-4 select-none max-h-[280px] overflow-y-auto"
            style={{
              wordBreak: 'break-word',
              overflowWrap: 'break-word',
              fontFamily: isHindi ? hindiFontFamily : undefined,
              lineHeight: isHindi ? 1.9 : 1.7,
            }}
          >
            {isHindi
              ? targetGraphemes.map((g, idx) => {
                  let cls = "text-muted-foreground";
                  if (idx < typedGraphemes.length) {
                    cls = typedGraphemes[idx] === g ? "text-success" : "text-destructive bg-destructive/15 rounded";
                  } else if (idx === typedGraphemes.length) {
                    cls = "text-foreground bg-primary/20 underline decoration-primary";
                  }
                  return (
                    <span key={idx} className={cls}>
                      {g}
                    </span>
                  );
                })
              : text.split("").map((char, index) => (
                  <span
                    key={index}
                    className={`${getHighlightClassName(typingSettings.highlightMode, index, currentIndex, text, userInput)} ${getCaretClassName(typingSettings.caretStyle, typingSettings.smoothCaret, index === currentIndex)}`}
                  >
                    {char}
                  </span>
                ))}
          </div>

          <textarea
            ref={inputRef}
            value={userInput}
            onKeyDown={isHindi ? hindiEngine.handleKeyDown : undefined}
            onChange={isHindi ? hindiEngine.handleChange : handleEnglishChange}
            className="w-full p-4 text-xl border-2 border-border rounded-lg focus:outline-none focus:border-primary resize-none bg-background"
            style={{
              fontFamily: isHindi ? hindiFontFamily : undefined,
              lineHeight: isHindi ? 1.8 : 1.5,
            }}
            placeholder={
              isStarted
                ? ""
                : isHindi
                  ? `यहाँ ${layoutDef.shortName} लेआउट में टाइप करना शुरू करें...`
                  : "Start typing here..."
            }
            rows={4}
            autoFocus
            spellCheck={false}
          />
        </Card>

        {/* Dynamic Virtual Hindi Keyboard */}
        {isHindi && hindiConfig.showVirtualKeyboard && (
          <div className="mb-6">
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
              lastFeedback={lastFeedback}
              onKeyPress={(char, code) => {
                hindiEngine.insertVirtualKey(char, code, inputRef.current);
                inputRef.current?.focus();
              }}
            />
          </div>
        )}

        {/* Below Typing Box Ad */}
        <AdBanner slot="1000000005" format="horizontal" className="my-4" />

        {/* Controls */}
        <div className="flex justify-center gap-4">
          <Button onClick={handleRestart} variant="outline" size="lg">
            <RotateCcw className="h-5 w-5 mr-2" />
            {isHindi ? "पुनः आरंभ" : "Restart"}
          </Button>
          {isStarted && (
            <Button onClick={handleFinish} size="lg">
              {isHindi ? "टेस्ट समाप्त करें" : "Finish Test"}
            </Button>
          )}
        </div>
      </main>
      <Footer />
      </AdLayout>
    </div>
  );
};

export default TypingTest;
