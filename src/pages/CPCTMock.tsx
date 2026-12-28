import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { saveTestRecord } from "@/lib/progressTracker";
import { trackMissedKeys } from "@/lib/missedKeysTracker";
import { Trophy, RotateCcw, Clock, AlertTriangle, Keyboard } from "lucide-react";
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

const cpctTexts = {
  english: [
    "Madhya Pradesh Professional Examination Board conducts the Computer Proficiency Certification Test for candidates seeking government jobs requiring computer skills. The examination evaluates typing speed accuracy and basic computer knowledge. Candidates must demonstrate proficiency in both Hindi and English typing to qualify for various government positions across the state.",
    "The Government of India has implemented various digital initiatives to improve public service delivery and promote transparency in governance. These programs aim to bridge the digital divide and empower citizens with access to government services through electronic platforms. The Digital India program has been instrumental in transforming the country's governance framework.",
    "Environmental conservation is a critical challenge facing our nation today. Sustainable development practices must be adopted across all sectors including agriculture industry and urban planning. The government has launched several initiatives to promote renewable energy reduce carbon emissions and protect natural resources for future generations.",
  ],
  hindi: [
    "मध्य प्रदेश व्यावसायिक परीक्षा मंडल कंप्यूटर दक्षता प्रमाणन परीक्षा का आयोजन करता है। यह परीक्षा उन अभ्यर्थियों के लिए है जो सरकारी नौकरियों में कंप्यूटर कौशल की आवश्यकता वाले पदों पर आवेदन करना चाहते हैं। परीक्षा में टाइपिंग गति सटीकता और बुनियादी कंप्यूटर ज्ञान का मूल्यांकन किया जाता है।",
    "भारत सरकार ने सार्वजनिक सेवा वितरण में सुधार और शासन में पारदर्शिता को बढ़ावा देने के लिए विभिन्न डिजिटल पहल लागू की हैं। इन कार्यक्रमों का उद्देश्य डिजिटल विभाजन को पाटना और नागरिकों को इलेक्ट्रॉनिक प्लेटफार्मों के माध्यम से सरकारी सेवाओं तक पहुंच प्रदान करना है।",
    "पर्यावरण संरक्षण आज हमारे राष्ट्र के समक्ष एक गंभीर चुनौती है। कृषि उद्योग और शहरी नियोजन सहित सभी क्षेत्रों में सतत विकास प्रथाओं को अपनाना आवश्यक है। सरकार ने नवीकरणीय ऊर्जा को बढ़ावा देने कार्बन उत्सर्जन को कम करने और भविष्य की पीढ़ियों के लिए प्राकृतिक संसाधनों की रक्षा करने के लिए कई पहल शुरू की हैं।",
  ],
};

const CPCTMock = () => {
  const { isHindi } = useLanguage();
  const { hindiConfig, setVirtualKeyboardMode, setActiveSessionRunning } = useFont();
  const [isStarted, setIsStarted] = useState(false);
  const [text, setText] = useState("");
  const [userInput, setUserInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(900); // 15 min
  const [isFinished, setIsFinished] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [activeCode, setActiveCode] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const layoutDef = getLayoutDefinition(hindiConfig.layout);
  const hindiFontFamily = getFontCssFamily(hindiConfig.fontId);

  useEffect(() => {
    setActiveSessionRunning(isStarted && !isFinished);
    return () => setActiveSessionRunning(false);
  }, [isStarted, isFinished, setActiveSessionRunning]);

  const startTest = () => {
    const texts = isHindi ? cpctTexts.hindi : cpctTexts.english;
    const shuffled = [...texts].sort(() => Math.random() - 0.5);
    setText(shuffled.join(' '));
    setUserInput("");
    setTimeLeft(900);
    setIsStarted(true);
    setIsFinished(false);
    setShowResult(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const finishTest = useCallback(() => {
    setIsFinished(true);
    setActiveSessionRunning(false);
    trackMissedKeys(text, userInput);
    const elapsed = Math.max(900 - timeLeft, 1);

    if (isHindi) {
      const ev = evaluateHindiInput(text, userInput, elapsed);
      saveTestRecord({
        type: 'exam',
        wpm: ev.grossWpm,
        grossWpm: ev.grossWpm,
        netWpm: ev.netWpm,
        cpm: ev.cpm,
        kpm: ev.kpm,
        accuracy: ev.accuracy,
        errors: ev.errors,
        matraErrors: ev.matraErrors,
        timeSpent: elapsed,
        title: `CPCT Mock Test (${layoutDef.shortName})`,
        language: 'hi',
        layout: hindiConfig.layout,
        encoding: hindiConfig.encoding,
      });
    } else {
      const minutes = elapsed / 60;
      const words = userInput.trim().split(/\s+/).filter(Boolean).length;
      const wpm = Math.round(words / minutes);
      let errors = 0;
      for (let i = 0; i < userInput.length; i++) {
        if (userInput[i] !== text[i]) errors++;
      }
      const accuracy = userInput.length > 0 ? Math.round(((userInput.length - errors) / userInput.length) * 100) : 0;
      saveTestRecord({
        type: 'exam', wpm, accuracy, errors,
        timeSpent: elapsed,
        title: 'CPCT Mock Test',
        language: 'en',
      });
    }
    setShowResult(true);
  }, [text, userInput, timeLeft, isHindi, layoutDef.shortName, hindiConfig.layout, hindiConfig.encoding, setActiveSessionRunning]);

  useEffect(() => {
    if (isStarted && timeLeft > 0 && !isFinished) {
      const timer = setInterval(() => setTimeLeft(p => p - 1), 1000);
      return () => clearInterval(timer);
    }
    if (timeLeft === 0 && isStarted && !isFinished) finishTest();
  }, [isStarted, timeLeft, isFinished, finishTest]);

  const hindiEngine = useHindiTypingInput({
    enabled: isHindi,
    layoutId: hindiConfig.layout,
    value: userInput,
    onChange: setUserInput,
    disableBackspace: true,
    targetText: text,
    onKeyFeedback: (code) => {
      setActiveCode(code);
      setTimeout(() => setActiveCode(""), 180);
    },
  });

  const getStats = () => {
    const elapsed = Math.max(900 - timeLeft, 1);
    if (isHindi) {
      const ev = evaluateHindiInput(text, userInput, elapsed);
      const passed = ev.netWpm >= 20 && ev.accuracy >= 80;
      return { wpm: ev.netWpm, errors: ev.errors, accuracy: ev.accuracy, passed, matraErrors: ev.matraErrors };
    }
    const minutes = elapsed / 60;
    const words = userInput.trim().split(/\s+/).filter(Boolean).length;
    const wpm = Math.round(words / minutes);
    let errors = 0;
    for (let i = 0; i < userInput.length; i++) {
      if (userInput[i] !== text[i]) errors++;
    }
    const accuracy = userInput.length > 0 ? Math.round(((userInput.length - errors) / userInput.length) * 100) : 0;
    const passed = wpm >= 30 && accuracy >= 80;
    return { wpm, errors, accuracy, passed, matraErrors: 0 };
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  const liveStats = getStats();
  const nextHint = isHindi ? getNextKeyHint(hindiConfig.layout, text, userInput) : null;
  const targetGraphemes = isHindi ? segmentGraphemes(text) : [];
  const typedGraphemes = isHindi ? segmentGraphemes(userInput) : [];

  if (!isStarted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SEO title="CPCT Mock Test — Free Online CPCT Typing Test" description="Free CPCT mock typing test online. Practice with real exam paragraphs and instant WPM analysis." keywords="cpct mock test, cpct typing test, cpct online practice" breadcrumbs={[{name:"Home",path:"/"},{name:"CPCT Mock",path:"/cpct-mock"}]} />
        <Navbar />
        <main className="container mx-auto px-4 py-8 flex-1 flex items-center justify-center">
          <Card className="p-6 sm:p-8 max-w-lg text-center">
            <h1 className="text-3xl font-bold mb-3">📝 CPCT Mock Test</h1>
            {isHindi && (
              <div className="flex justify-center gap-2 mb-3">
                <Badge variant="default" className="gap-1">
                  <Keyboard className="h-3 w-3" /> {layoutDef.shortName}
                </Badge>
                <Badge variant="outline">{hindiConfig.encoding.toUpperCase()}</Badge>
              </div>
            )}
            <p className="text-muted-foreground mb-5">
              {isHindi
                ? "MP CPCT परीक्षा पैटर्न — 15 मिनट, हिंदी न्यूनतम 20 WPM, 80% सटीकता, Backspace बंद"
                : "MP CPCT exam pattern — 15 minutes, minimum 30 WPM, 80% accuracy, no backspace allowed"}
            </p>
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-muted rounded-lg p-3">
                <Clock className="h-5 w-5 mx-auto mb-1 text-primary" />
                <p className="text-sm font-bold">15 min</p>
              </div>
              <div className="bg-muted rounded-lg p-3">
                <Trophy className="h-5 w-5 mx-auto mb-1 text-primary" />
                <p className="text-sm font-bold">{isHindi ? "20 WPM" : "30 WPM"}</p>
              </div>
              <div className="bg-muted rounded-lg p-3">
                <AlertTriangle className="h-5 w-5 mx-auto mb-1 text-destructive" />
                <p className="text-sm font-bold">{isHindi ? "बैकस्पेस बंद" : "No Backspace"}</p>
              </div>
            </div>
            <Button onClick={startTest} size="lg" className="w-full">{isHindi ? "परीक्षा शुरू करें" : "Start Exam"}</Button>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="container mx-auto px-4 py-6 flex-1">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">{isHindi ? "समय" : "Time Left"}</p>
            <p className="text-2xl font-bold text-primary">{formatTime(timeLeft)}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">WPM</p>
            <p className="text-2xl font-bold">{liveStats.wpm}</p>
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

        <Progress value={Math.min(100, (userInput.length / Math.max(text.length, 1)) * 100)} className="h-2 mb-5" />

        <Card className="p-4 sm:p-6 mb-5">
          <div
            className="text-lg sm:text-xl leading-relaxed mb-4 select-none max-h-[240px] overflow-y-auto"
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
                          : "text-destructive bg-destructive/15"
                        : i === typedGraphemes.length
                          ? "bg-primary/20 underline"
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
              if (e.key === "Backspace" || e.key === "Delete") {
                e.preventDefault();
                return;
              }
              if (isHindi) hindiEngine.handleKeyDown(e);
            }}
            onChange={(e) => {
              if (e.target.value.length < userInput.length) return;
              if (isHindi) hindiEngine.handleChange(e);
              else setUserInput(e.target.value);
            }}
            className="w-full p-4 text-lg border-2 border-border rounded-lg focus:outline-none focus:border-primary resize-none bg-background"
            style={{ fontFamily: isHindi ? hindiFontFamily : undefined }}
            placeholder={isHindi ? `यहाँ ${layoutDef.shortName} में टाइप करें (Backspace बंद)...` : "Start typing (Backspace disabled)..."}
            rows={4}
            autoFocus
            spellCheck={false}
          />
        </Card>

        {isHindi && hindiConfig.showVirtualKeyboard && (
          <div className="mb-5">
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
                if (char === "BACKSPACE") return;
                hindiEngine.insertVirtualKey(char, code, inputRef.current);
                inputRef.current?.focus();
              }}
            />
          </div>
        )}

        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={startTest} className="gap-2">
            <RotateCcw className="h-4 w-4" /> {isHindi ? "पुनः आरंभ" : "Restart"}
          </Button>
          <Button onClick={finishTest}>{isHindi ? "परीक्षा समाप्त करें" : "Submit Exam"}</Button>
        </div>
      </main>

      <Dialog open={showResult} onOpenChange={setShowResult}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-2xl text-center">
              {liveStats.passed ? (isHindi ? "🎉 बधाई हो! उत्तीर्ण" : "🎉 Congratulations! PASSED") : (isHindi ? "अभ्यास जारी रखें" : "Keep Practicing")}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-3 my-4 text-center">
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">WPM</p>
              <p className="text-2xl font-bold">{liveStats.wpm}</p>
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">{isHindi ? "सटीकता" : "Accuracy"}</p>
              <p className="text-2xl font-bold text-success">{liveStats.accuracy}%</p>
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">{isHindi ? "गलतियाँ" : "Errors"}</p>
              <p className="text-2xl font-bold text-destructive">{liveStats.errors}</p>
            </div>
          </div>
          <Button onClick={startTest} className="w-full">{isHindi ? "फिर से प्रयास करें" : "Try Again"}</Button>
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

export default CPCTMock;
