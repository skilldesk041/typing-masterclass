import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Globe,
  Hand,
  Keyboard,
  Languages,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

const About = () => {
  const navigate = useNavigate();
  const { isHindi } = useLanguage();

  useEffect(() => {
    document.title = isHindi
      ? "हमारे बारे में | Typing Master"
      : "About Us | Typing Master";
  }, [isHindi]);

  const features = [
    {
      icon: Zap,
      title: isHindi ? "स्पीड टेस्ट व फास्ट ट्रैक" : "Speed Tests & Fast Track",
      desc: isHindi
        ? "1, 3, 5 मिनट के सटीक टेस्ट और कस्टम टाइमर के साथ तुरंत WPM, CPM और सटीकता मापें।"
        : "Measure real-time WPM, CPM, and accuracy with 1, 3, and 5-minute tests plus Fast Track drills.",
    },
    {
      icon: Languages,
      title: isHindi ? "संपूर्ण हिंदी व अंग्रेज़ी टाइपिंग" : "Full Hindi & English Support",
      desc: isHindi
        ? "InScript, InScript 2, Remington GAIL, Remington CBI, Kruti Dev 010 और DevLys 010 का सत्यापित समर्थन।"
        : "Verified support for QWERTY, InScript, InScript 2, Remington GAIL, Remington CBI, Kruti Dev 010, and DevLys 010.",
    },
    {
      icon: BookOpen,
      title: isHindi ? "संरचित कोर्स व पाठ" : "Structured Course & Lessons",
      desc: isHindi
        ? "शुरुआती से उन्नत स्तर तक चरण-दर-चरण पाठ, हिंदी वर्ड बिल्डर और लेआउट-आधारित अभ्यास।"
        : "Step-by-step lessons from Home Row to advanced exam paragraphs, plus the Hindi Word Builder.",
    },
    {
      icon: Hand,
      title: isHindi ? "फिंगर हीटमैप और एनालिटिक्स" : "Finger Heatmap & Analytics",
      desc: isHindi
        ? "इंटरैक्टिव कीबोर्ड हीटमैप, उंगली-वार सटीकता, त्रुटि विश्लेषण और लक्षित अभ्यास जनरेटर।"
        : "Interactive keyboard heatmap, estimated finger breakdown, error analysis, and targeted drills.",
    },
    {
      icon: Award,
      title: isHindi ? "सरकारी परीक्षा मॉक टेस्ट" : "Exam Mock Tests",
      desc: isHindi
        ? "CPCT, SSC, UPSSSC, High Court, RSCIT और अन्य राज्य स्तरीय टाइपिंग परीक्षाओं की तैयारी।"
        : "Realistic simulations for CPCT, SSC, UPSSSC, High Court, RSCIT, and clerical typing exams.",
    },
    {
      icon: Gamepad2,
      title: isHindi ? "इंटरैक्टिव टाइपिंग गेम्स" : "Interactive Typing Games",
      desc: isHindi
        ? "Falling Words, Speed Race, Word Shooter, Space Typing, Zombie Typing और Word Marathon।"
        : "6 fun typing games including Falling Words, Speed Race, Word Shooter, Space Typing, Zombie Typing, and Word Marathon.",
    },
  ];

  const highlights = [
    { label: isHindi ? "मुफ़्त कोर टूल्स" : "Free Core Tools", value: "100%" },
    { label: isHindi ? "कीबोर्ड लेआउट्स" : "Keyboard Layouts", value: "7+" },
    { label: isHindi ? "टाइपिंग गेम्स" : "Typing Games", value: "6" },
    { label: isHindi ? "ऑफ़लाइन PWA" : "Offline Ready", value: "Yes" },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title="About Typing Master — Free Hindi & English Typing Platform"
        description="Learn about Typing Master, built by Vinkal Prajapati to help students and professionals master English and Hindi touch typing with real analytics."
        keywords="about typing master, vinkal prajapati, hindi typing platform, cpct typing"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "हमारे बारे में" : "About", path: "/about" },
        ]}
      />
      <Navbar />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 max-w-5xl space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4">
          <Badge variant="outline" className="gap-1.5 px-3 py-1 border-primary/40 bg-primary/5 text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {isHindi ? "आधुनिक टाइपिंग सीखने का मंच" : "Modern Typing Learning Platform"}
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            {isHindi ? "Typing Master के बारे में" : "About Typing Master"}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            {isHindi
              ? "Typing Master विद्यार्थियों, सरकारी परीक्षा अभ्यर्थियों और प्रोफेशनल्स के लिए बनाया गया एक आधुनिक हिंदी व अंग्रेज़ी टाइपिंग प्लेटफ़ॉर्म है। हमारा लक्ष्य बिना किसी अनावश्यक जटिलता के सटीक, तेज़ और वैज्ञानिक टाइपिंग अभ्यास उपलब्ध कराना है।"
              : "Typing Master is a modern English and Hindi touch-typing platform built for students, government exam aspirants, and professionals. Our goal is to make accurate, fast, data-driven typing practice accessible on every device."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => navigate("/typing-test")} className="gap-2">
              <Keyboard className="h-4 w-4" />
              {isHindi ? "टाइपिंग टेस्ट शुरू करें" : "Start Typing Test"}
            </Button>
            <Button variant="outline" onClick={() => navigate("/contact")} className="gap-2">
              <Mail className="h-4 w-4" />
              {isHindi ? "संपर्क करें" : "Contact Us"}
            </Button>
          </div>
        </section>

        {/* Stats Strip */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {highlights.map((h) => (
            <Card key={h.label} className="p-5 text-center border-border/80">
              <p className="text-2xl sm:text-3xl font-bold text-primary">{h.value}</p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">{h.label}</p>
            </Card>
          ))}
        </section>

        {/* Mission & Privacy Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-6 space-y-3 border-border/80">
            <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Target className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-foreground">
              {isHindi ? "हमारा मिशन" : "Our Mission"}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isHindi
                ? "हर विद्यार्थी को उसके पसंदीदा कीबोर्ड लेआउट (जैसे InScript, Remington GAIL, Kruti Dev) में उच्च गति और 95%+ सटीकता हासिल करने में मदद करना। हम वास्तविक अभ्यास डेटा के आधार पर कमजोर कुंजियों की पहचान करके सुधार को आसान बनाते हैं।"
                : "To empower learners across India and worldwide to build 95%+ typing accuracy and confident speed in both English and Hindi. By turning real typing telemetry into clear recommendations, we replace guesswork with measurable improvement."}
            </p>
          </Card>

          <Card className="p-6 space-y-3 border-border/80">
            <div className="h-11 w-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-foreground">
              {isHindi ? "गोपनीयता-प्रथम और ऑफ़लाइन समर्थन" : "Privacy-First & Offline Ready"}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isHindi
                ? "आपका टाइपिंग इतिहास, प्रगति और विश्लेषण मुख्य रूप से आपके ब्राउज़र में सुरक्षित रहता है। आप Typing Master को Windows, macOS, Linux, Android और iOS पर PWA ऐप की तरह इंस्टॉल करके इंटरनेट के बिना भी अभ्यास जारी रख सकते हैं।"
                : "Your typing history, analytics, and settings are primarily stored locally in your browser. Typing Master also works as an installable Progressive Web App (PWA) so you can keep practicing offline anytime."}
            </p>
          </Card>
        </section>

        {/* Features Grid */}
        <section className="space-y-4">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
              {isHindi ? "हम क्या प्रदान करते हैं" : "What We Offer"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {isHindi
                ? "सीखने से लेकर परीक्षा तैयारी और एनालिटिक्स तक सब कुछ एक जगह।"
                : "Everything you need from beginner touch typing to competitive exam readiness."}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => (
              <Card key={f.title} className="p-5 space-y-2.5 border-border/80 hover:border-primary/40 transition-colors">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Who Built It */}
        <Card className="p-6 sm:p-8 border-border/80 space-y-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Globe className="h-5 w-5 text-primary" />
                {isHindi ? "किसके द्वारा विकसित" : "Developed by Vinkal Prajapati"}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isHindi
                  ? "Typing Master को Vinkal Prajapati द्वारा विद्यार्थियों और सरकारी परीक्षा अभ्यर्थियों की वास्तविक जरूरतों को ध्यान में रखकर लगातार अपडेट और बेहतर किया जाता है।"
                  : "Typing Master is actively built and maintained by Vinkal Prajapati with continuous improvements driven by feedback from students, typing instructors, and exam candidates."}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {isHindi ? "लगातार अपडेट्स" : "Regular Updates"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {isHindi ? "मोबाइल व डेस्कटॉप तैयार" : "Responsive & PWA"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {isHindi ? "सत्यापित हिंदी लेआउट्स" : "Verified Hindi Layouts"}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate("/about-developer")}>
                {isHindi ? "डेवलपर प्रोफ़ाइल" : "About Developer"}
              </Button>
              <Button onClick={() => navigate("/contact")}>
                {isHindi ? "संपर्क करें" : "Get in Touch"}
              </Button>
            </div>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default About;
