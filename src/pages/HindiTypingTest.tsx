import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdLayout from "@/components/AdLayout";
import AdBanner from "@/components/AdBanner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Keyboard } from "lucide-react";
import SEO from "@/components/SEO";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { HINDI_LAYOUT_LIST, HindiLayoutId } from "@/lib/hindi";

const HindiTypingTest = () => {
  const navigate = useNavigate();
  const { setIsHindi } = useLanguage();
  const { setHindiKeyboardLayout, updateHindiConfig } = useFont();

  useEffect(() => {
    document.title = "Hindi Typing Test | हिंदी टाइपिंग टेस्ट - InScript, Remington, Kruti Dev";
  }, []);

  const launchLayout = (layoutId: HindiLayoutId) => {
    setHindiKeyboardLayout(layoutId);
    updateHindiConfig({ configured: true });
    setIsHindi(true);
    navigate("/typing-test");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO title="Hindi Typing Test — Free Online Mangal / Kruti Dev Practice" description="Free Hindi typing test online with Mangal and Kruti Dev font support. Practice Inscript and Remington layouts for CPCT and government exams." keywords="hindi typing test, mangal typing, kruti dev typing, cpct hindi typing" breadcrumbs={[{name:"Home",path:"/"},{name:"Hindi Typing Test",path:"/hindi-typing-test"}]} />
      <Navbar />
      <AdLayout>
        <main className="container mx-auto px-4 py-8 flex-1">
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              हिंदी टाइपिंग टेस्ट | Hindi Typing Test
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Type Hindi directly in your browser using your English keyboard — no software installation required. Choose any verified layout below and start immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto mb-10">
            {HINDI_LAYOUT_LIST.map((layout) => (
              <div
                key={layout.id}
                className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-primary/50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Keyboard className="h-5 w-5 text-primary" />
                      <h2 className="text-lg font-bold">{layout.shortName}</h2>
                    </div>
                    <Badge variant={layout.category === 'unicode' ? 'default' : 'secondary'}>
                      {layout.category === 'unicode' ? 'Unicode' : 'Legacy'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{layout.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {layout.examSupport.map((ex) => (
                      <Badge key={ex} variant="outline" className="text-[10px]">
                        {ex}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button className="gap-2 w-full" onClick={() => launchLayout(layout.id)}>
                  <Play className="h-4 w-4" /> Start {layout.shortName}
                </Button>
              </div>
            ))}
          </div>

          <AdBanner slot="4000000002" format="horizontal" className="my-8" />

          <section className="max-w-4xl mx-auto prose prose-sm dark:prose-invert">
            <h2 className="text-2xl font-bold text-foreground mb-4">हिंदी टाइपिंग टेस्ट के बारे में</h2>
            <p className="text-muted-foreground mb-4">
              Our integrated browser-based Hindi typing engine lets you practice Remington GAIL, Remington CBI, Hindi InScript, InScript 2, Hindi Phonetic, Kruti Dev 010 and DevLys 010 using any standard English US keyboard.
            </p>
            <h3 className="text-xl font-semibold text-foreground mb-3">CPCT Hindi Typing Requirements</h3>
            <p className="text-muted-foreground mb-4">
              The CPCT (Computer Proficiency Certification Test) evaluates candidates in a 15-minute typing test with strict accuracy benchmarks. Use our Advanced Exam Mode and CPCT Mock to practice with real exam rules.
            </p>
          </section>
        </main>
        <Footer />
      </AdLayout>
    </div>
  );
};

export default HindiTypingTest;
