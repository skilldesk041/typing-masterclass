import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";

const PrivacyPolicy = () => {
  const navigate = useNavigate();
  const { isHindi } = useLanguage();

  useEffect(() => {
    document.title = isHindi ? "गोपनीयता नीति | Typing Master" : "Privacy Policy | Typing Master";
  }, [isHindi]);

  const sections = [
    {
      id: "info",
      title: "1. Information We Collect",
      body: "Typing Master collects typing practice results (WPM, CPM, accuracy, errors, session duration, keyboard layout, and language preferences) to power your progress tracking and Finger Heatmap analytics. If you voluntarily create a student account, we store your name, email address, and generated Student ID via Firebase Authentication.",
    },
    {
      id: "local-storage",
      title: "2. Local Browser Storage & Offline Data",
      body: "Most typing records, draft texts, theme preferences, keyboard layouts, and heatmap telemetry are stored locally in your browser using localStorage and service worker caching. This allows Typing Master to work offline as a Progressive Web App (PWA) without sending every keystroke to any external server. Clearing your browser data will remove locally stored progress.",
    },
    {
      id: "cookies",
      title: "3. Cookies & Advertising (Google AdSense)",
      body: "We may display advertisements served by Google AdSense. Google and its partners may use cookies to serve ads based on your prior visits to this website or other sites on the Internet. You can opt out of personalized advertising at any time by visiting Google Ads Settings (https://adssettings.google.com).",
    },
    {
      id: "analytics",
      title: "4. Analytics & Performance Monitoring",
      body: "We use privacy-respecting analytics (including Google / Firebase Analytics where enabled) to understand aggregate page visits, device categories, and general usage trends so we can improve site reliability, loading speed, and feature quality.",
    },
    {
      id: "payments",
      title: "5. Payments & Third-Party Services",
      body: "If you purchase an optional Premium plan, payment processing is handled securely through third-party payment gateways such as Razorpay. We do not store your credit/debit card numbers, CVV, or UPI PIN on our servers. Third-party services operate under their own respective privacy policies.",
    },
    {
      id: "security",
      title: "6. Data Security",
      body: "We follow industry-standard practices including HTTPS encryption, authenticated access for student accounts, and minimal telemetry collection. However, no method of electronic transmission or storage is 100% secure, and we encourage users to use strong, unique passwords.",
    },
    {
      id: "children",
      title: "7. Children's Privacy",
      body: "Typing Master is an educational platform suitable for learners of all ages. We do not knowingly collect sensitive personal information from children without appropriate consent. If you believe a child has submitted personal data inappropriately, please contact us for removal.",
    },
    {
      id: "rights",
      title: "8. Your Rights & Data Deletion",
      body: "You have full control over your locally stored data and may clear your typing history, missed keys, and preferences from the Settings dialog or your browser settings at any time. For account-related deletion or inquiries, reach out via our Contact page.",
    },
    {
      id: "updates",
      title: "9. Changes to This Policy",
      body: "We may update this Privacy Policy periodically to reflect new features, legal requirements, or service improvements. Any updates will be posted on this page with a revised 'Last Updated' date.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title="Privacy Policy — Typing Master"
        description="Read how Typing Master collects, stores, and protects your typing data, local storage, cookies, analytics, and student account information."
        keywords="privacy policy, typing master privacy, data protection, cookies"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "गोपनीयता नीति" : "Privacy Policy", path: "/privacy-policy" },
        ]}
      />
      <Navbar />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 max-w-4xl space-y-6">
        <div className="space-y-2">
          <Badge variant="outline" className="gap-1.5 px-3 py-1 border-primary/40 bg-primary/5 text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isHindi ? "गोपनीयता और डेटा सुरक्षा" : "Privacy & Data Protection"}
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            {isHindi ? "गोपनीयता नीति (Privacy Policy)" : "Privacy Policy"}
          </h1>
          <p className="text-sm text-muted-foreground">
            <strong>Last updated:</strong> December 2026
          </p>
        </div>

        <Card className="p-6 border-border/80 space-y-2">
          <p className="text-sm font-semibold text-foreground mb-2">
            {isHindi ? "विषय सूची (Table of Contents)" : "Table of Contents"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="text-muted-foreground hover:text-primary transition-colors">
                {s.title}
              </a>
            ))}
          </div>
        </Card>

        <Card className="p-6 sm:p-8 border-border/80 space-y-6">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="space-y-2 scroll-mt-20">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">{s.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
            </section>
          ))}

          <section className="pt-4 border-t space-y-2">
            <h2 className="text-lg font-bold text-foreground">10. Contact Us</h2>
            <p className="text-sm text-muted-foreground">
              If you have any questions about this Privacy Policy, please visit our{" "}
              <button type="button" onClick={() => navigate("/contact")} className="text-primary font-medium hover:underline">
                Contact &amp; Support page
              </button>.
            </p>
          </section>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
