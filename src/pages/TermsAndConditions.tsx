import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FileText } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

const TermsAndConditions = () => {
  const navigate = useNavigate();
  const { isHindi } = useLanguage();

  useEffect(() => {
    document.title = isHindi
      ? "नियम और शर्तें | Typing Master"
      : "Terms & Conditions | Typing Master";
  }, [isHindi]);

  const sections = [
    {
      title: "1. Acceptance of Terms",
      body: "By accessing or using Typing Master (including its web application and installable PWA), you agree to comply with and be bound by these Terms and Conditions. If you do not agree with any part of these terms, please discontinue use of the platform.",
    },
    {
      title: "2. Description of Service",
      body: "Typing Master provides online and offline-capable typing tests, structured lessons, Hindi and English typing layouts, Finger Heatmap analytics, Advanced Typing Lab, mock exam simulations, and educational games for personal skill development.",
    },
    {
      title: "3. User Accounts & Responsibilities",
      body: "Optional student accounts are provided to organize progress and unlock premium curriculum features. You are responsible for maintaining the confidentiality of your login credentials and for all activity conducted under your account.",
    },
    {
      title: "4. Acceptable Use",
      body: "You agree not to misuse the platform, attempt to disrupt services, bypass access controls, automate fraudulent scores/leaderboard entries, scrape content at scale, or upload unlawful, harmful, or infringing files into practice tools.",
    },
    {
      title: "5. Free & Premium Plans",
      body: "Core typing practice features are offered free of charge. Optional paid upgrades provide expanded access to structured lessons and features as described on the Pricing page. Plan terms, pricing, and availability may change with notice.",
    },
    {
      title: "6. Intellectual Property",
      body: "All original software code, UI design, visual assets, branding, structured course material, and custom illustrations on Typing Master are protected by applicable copyright and intellectual property laws. Unauthorized copying, redistribution, or commercial reselling is prohibited.",
    },
    {
      title: "7. Uploaded Documents & User Content",
      body: "When you import PDF, DOCX, TXT, or image files into the Advanced Typing Lab, files are processed locally inside your browser for practice. You remain solely responsible for ensuring you have the rights to use any document you load.",
    },
    {
      title: "8. Service Availability & Updates",
      body: "We strive to keep Typing Master fast, accurate, and available, including offline support for cached features. However, we may perform updates, maintenance, or feature modifications without prior notice.",
    },
    {
      title: "9. Limitation of Liability",
      body: "Typing Master is provided 'as is' and 'as available' without warranties of any kind. We are not liable for any direct, indirect, incidental, or consequential damages resulting from your use of the platform, including loss of locally stored browser data or exam outcomes.",
    },
    {
      title: "10. Governing Law & Changes",
      body: "These terms are governed by the laws of India. We reserve the right to update these Terms and Conditions at any time; continued use of the platform after changes are posted constitutes acceptance of the updated terms.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title="Terms and Conditions — Typing Master"
        description="Read the terms and conditions governing the use of Typing Master, including accounts, acceptable use, intellectual property, and limitations."
        keywords="terms and conditions, typing master terms, user agreement"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "नियम और शर्तें" : "Terms & Conditions", path: "/terms-and-conditions" },
        ]}
      />
      <Navbar />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 max-w-4xl space-y-6">
        <div className="space-y-2">
          <Badge variant="outline" className="gap-1.5 px-3 py-1 border-primary/40 bg-primary/5 text-primary">
            <FileText className="h-3.5 w-3.5" />
            {isHindi ? "उपयोग की शर्तें" : "Legal Agreement"}
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            {isHindi ? "नियम और शर्तें (Terms & Conditions)" : "Terms & Conditions"}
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
            <h2 className="text-lg font-bold text-foreground">11. Contact</h2>
            <p className="text-sm text-muted-foreground">
              Questions regarding these Terms &amp; Conditions can be sent via our{" "}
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

export default TermsAndConditions;
