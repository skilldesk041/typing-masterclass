import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

const Disclaimer = () => {
  const navigate = useNavigate();
  const { isHindi } = useLanguage();

  useEffect(() => {
    document.title = isHindi ? "अस्वीकरण (Disclaimer) | Typing Master" : "Disclaimer | Typing Master";
  }, [isHindi]);

  const sections = [
    {
      title: "1. General Educational Purpose",
      body: "All tools, lessons, paragraphs, mock tests, and analytics on Typing Master are provided strictly for educational and self-improvement purposes. Typing Master is an independent platform and is not affiliated with any government recruitment board, examination authority, or official agency.",
    },
    {
      title: "2. Speed, Accuracy & Finger Analytics Variance",
      body: "While we strive for accurate WPM, CPM, and error calculations, actual results may vary based on browser behavior, keyboard hardware, operating system IME handling, and screen refresh rates. Finger-wise analytics in the Finger Heatmap are estimated from standard touch-typing key assignments, because standard keyboards cannot detect which physical finger pressed a key.",
    },
    {
      title: "3. No Guarantee of Exam Results",
      body: "Mock tests (such as CPCT, SSC, UPSSSC, or High Court simulations) are designed for practice only. We do not guarantee specific typing speed improvements, qualifying scores, or selection in any official examination.",
    },
    {
      title: "4. Hindi Fonts & Legacy Layout Adapters",
      body: "For convenience inside modern web browsers, legacy typewriter layouts (such as Kruti Dev 010 and DevLys 010) operate with Unicode preview adapters. Minor rendering or matra-ordering differences may exist compared to desktop exam software installed at official exam centers.",
    },
    {
      title: "5. AI-Assisted Features",
      body: "Optional AI-generated paragraphs, spelling suggestions, or coaching feedback inside the Advanced Typing Lab are automated outputs intended as study aids and may occasionally contain inaccuracies. Always verify important formal or exam material manually.",
    },
    {
      title: "6. External Links & Third-Party Tools",
      body: "Typing Master may include links to external resources (such as Z Typers or developer articles). We do not control and are not responsible for the content, availability, or privacy practices of external third-party websites.",
    },
    {
      title: "7. Advertising Disclosure",
      body: "This platform may display advertisements through third-party networks such as Google AdSense. Advertisements are selected and served independently by those networks, and we do not endorse advertised products or services.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title="Disclaimer — Typing Master"
        description="Read the official disclaimer for Typing Master covering educational purpose, exam simulations, estimated finger analytics, and third-party links."
        keywords="disclaimer, typing master disclaimer, exam simulation notice"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "अस्वीकरण" : "Disclaimer", path: "/disclaimer" },
        ]}
      />
      <Navbar />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 max-w-4xl space-y-6">
        <div className="space-y-2">
          <Badge variant="outline" className="gap-1.5 px-3 py-1 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            {isHindi ? "महत्वपूर्ण सूचना" : "Important Notice"}
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            {isHindi ? "अस्वीकरण (Disclaimer)" : "Disclaimer"}
          </h1>
          <p className="text-sm text-muted-foreground">
            <strong>Last updated:</strong> December 2026
          </p>
        </div>

        <Card className="p-6 sm:p-8 border-border/80 space-y-6">
          {sections.map((s) => (
            <section key={s.title} className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">{s.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
            </section>
          ))}

          <section className="pt-4 border-t space-y-2">
            <h2 className="text-lg font-bold text-foreground">8. Contact</h2>
            <p className="text-sm text-muted-foreground">
              If you spot any error or need clarification, please reach out through our{" "}
              <button type="button" onClick={() => navigate("/contact")} className="text-primary font-medium hover:underline">
                Contact page
              </button>.
            </p>
          </section>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default Disclaimer;
