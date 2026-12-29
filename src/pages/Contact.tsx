import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

const CONTACT_MESSAGES_KEY = "tm_contact_messages";

const Contact = () => {
  const navigate = useNavigate();
  const { isHindi } = useLanguage();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("general");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = isHindi ? "संपर्क करें | Typing Master" : "Contact Us | Typing Master";
  }, [isHindi]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast({
        title: isHindi ? "कृपया सभी फ़ील्ड भरें" : "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    try {
      const existing = JSON.parse(localStorage.getItem(CONTACT_MESSAGES_KEY) || "[]");
      existing.push({
        id: Date.now(),
        name: name.trim(),
        email: email.trim(),
        subject,
        message: message.trim(),
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(CONTACT_MESSAGES_KEY, JSON.stringify(existing.slice(-20)));
    } catch {
      // ignore storage errors
    }

    setSubmitted(true);
    setName("");
    setEmail("");
    setMessage("");
    toast({
      title: isHindi ? "संदेश प्राप्त हुआ!" : "Message Received!",
      description: isHindi
        ? "हम जल्द ही आपसे संपर्क करेंगे।"
        : "Thank you for reaching out. We will respond soon.",
    });
  };

  const faqs = [
    {
      q: isHindi ? "क्या Typing Master मुफ़्त है?" : "Is Typing Master free to use?",
      a: isHindi
        ? "हाँ! टाइपिंग टेस्ट, फास्ट ट्रैक, हिंदी व अंग्रेज़ी अभ्यास, गेम्स, फिंगर हीटमैप और मुख्य पाठ बिल्कुल मुफ़्त हैं।"
        : "Yes! Core typing tests, Fast Track, English & Hindi practice, typing games, Finger Heatmap analytics, and free lessons are completely free.",
    },
    {
      q: isHindi ? "मेरा टाइपिंग डेटा कहाँ सुरक्षित रहता है?" : "Where is my typing data saved?",
      a: isHindi
        ? "आपका टाइपिंग इतिहास और एनालिटिक्स मुख्य रूप से आपके ब्राउज़र के लोकल स्टोरेज में सुरक्षित रहते हैं ताकि यह ऑफ़लाइन भी काम करे।"
        : "Your typing history, progress, and heatmap analytics are stored locally in your browser so the app works reliably even offline.",
    },
    {
      q: isHindi ? "कौन-से हिंदी कीबोर्ड लेआउट उपलब्ध हैं?" : "Which Hindi keyboard layouts are supported?",
      a: isHindi
        ? "InScript, InScript 2, Remington GAIL, Remington CBI, Kruti Dev 010 और DevLys 010 लेआउट पूरी तरह समर्थित हैं।"
        : "We support InScript, InScript 2, Remington GAIL, Remington CBI, Kruti Dev 010, and DevLys 010 layouts with matching fonts.",
    },
    {
      q: isHindi ? "मैं इस ऐप को कंप्यूटर या मोबाइल पर कैसे इंस्टॉल करूँ?" : "How can I install Typing Master as an app?",
      a: isHindi
        ? "साइडबार या प्रोफ़ाइल मेनू में 'ऐप डाउनलोड करें' (/download) पेज पर जाकर अपने डिवाइस के लिए चरण-दर-चरण इंस्टॉल गाइड देखें।"
        : "Visit the Download App (/download) page for step-by-step installation instructions for Windows, macOS, Linux, Android, and iOS.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-background flex flex-col">
      <SEO
        title="Contact Us & Support — Typing Master"
        description="Contact Typing Master support for help with Hindi/English typing layouts, bug reports, feature requests, or partnerships."
        keywords="contact typing master, typing master support, help, vinkal prajapati contact"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: isHindi ? "संपर्क" : "Contact", path: "/contact" },
        ]}
      />
      <Navbar />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 max-w-5xl space-y-10">
        {/* Header */}
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            {isHindi ? "संपर्क करें और सहायता" : "Contact Us & Support"}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            {isHindi
              ? "कोई सवाल, सुझाव, बग रिपोर्ट या सहयोग का प्रस्ताव है? हमें संदेश भेजें — हम मदद करने के लिए तैयार हैं।"
              : "Have a question, bug report, feature request, or feedback? Send us a message and we'll be glad to help."}
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-6">
          {/* Form */}
          <Card className="border-border/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <MessageSquare className="h-5 w-5 text-primary" />
                {isHindi ? "हमें संदेश भेजें" : "Send us a message"}
              </CardTitle>
              <CardDescription>
                {isHindi
                  ? "संदेश में अपनी समस्या या सुझाव स्पष्ट रूप से लिखें।"
                  : "Share clear details so we can resolve your request faster."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="py-8 text-center space-y-3">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                  <h3 className="text-xl font-bold text-foreground">
                    {isHindi ? "धन्यवाद! आपका संदेश सहेज लिया गया है।" : "Thank you! Your message has been recorded."}
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    {isHindi
                      ? "हम आपके सुझाव और सहायता अनुरोधों को प्राथमिकता देते हैं।"
                      : "We appreciate your feedback and review every message carefully."}
                  </p>
                  <Button variant="outline" onClick={() => setSubmitted(false)} className="mt-2">
                    {isHindi ? "एक और संदेश भेजें" : "Send Another Message"}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">
                        {isHindi ? "आपका नाम *" : "Full Name *"}
                      </label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={isHindi ? "जैसे: राहुल शर्मा" : "Your full name"}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-foreground mb-1 block">
                        {isHindi ? "ईमेल पता *" : "Email Address *"}
                      </label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">
                      {isHindi ? "विषय" : "Topic"}
                    </label>
                    <Select value={subject} onValueChange={setSubject}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">{isHindi ? "सामान्य सहायता" : "General Support"}</SelectItem>
                        <SelectItem value="hindi-layout">{isHindi ? "हिंदी लेआउट / फ़ॉन्ट सहायता" : "Hindi Layout / Font Help"}</SelectItem>
                        <SelectItem value="bug">{isHindi ? "बग रिपोर्ट" : "Bug Report"}</SelectItem>
                        <SelectItem value="feature">{isHindi ? "नए फ़ीचर का सुझाव" : "Feature Request"}</SelectItem>
                        <SelectItem value="billing">{isHindi ? "प्रीमियम / बिलिंग" : "Premium & Billing"}</SelectItem>
                        <SelectItem value="partnership">{isHindi ? "संस्थान / सहयोग" : "Institute / Partnership"}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">
                      {isHindi ? "संदेश *" : "Message *"}
                    </label>
                    <Textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={
                        isHindi
                          ? "अपना सवाल, सुझाव या समस्या यहाँ विस्तार से लिखें..."
                          : "Describe your question, feedback, or issue in detail..."
                      }
                      rows={5}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full gap-2">
                    <Send className="h-4 w-4" />
                    {isHindi ? "संदेश भेजें" : "Send Message"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Contact Info Cards */}
          <div className="space-y-4">
            <Card className="p-5 space-y-3 border-border/80">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm">
                    {isHindi ? "सपोर्ट एवं संपर्क" : "Support & Inquiries"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isHindi
                      ? "सीधे इस फ़ॉर्म के माध्यम से अपना संदेश भेजें या हमारे डेवलपर पेज से जुड़ें।"
                      : "Use the contact form for fastest routing, or connect via the developer profile."}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-2 border-t">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm">
                    {isHindi ? "उत्तर का समय" : "Response Time"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isHindi ? "आमतौर पर 24–48 कार्य घंटों के भीतर।" : "Typically within 24–48 business hours."}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-2 border-t">
                <div className="h-10 w-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-sm">
                    {isHindi ? "डेवलपर" : "Developer"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Vinkal Prajapati</p>
                  <button
                    type="button"
                    onClick={() => navigate("/about-developer")}
                    className="text-xs text-primary hover:underline mt-0.5"
                  >
                    {isHindi ? "प्रोफ़ाइल देखें →" : "View Profile →"}
                  </button>
                </div>
              </div>
            </Card>

            <Card className="p-5 space-y-2 border-border/80">
              <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                {isHindi ? "महत्वपूर्ण लिंक" : "Quick Links"}
              </h3>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <button type="button" onClick={() => navigate("/privacy-policy")} className="text-left text-muted-foreground hover:text-primary">
                  Privacy Policy →
                </button>
                <button type="button" onClick={() => navigate("/terms-and-conditions")} className="text-left text-muted-foreground hover:text-primary">
                  Terms &amp; Conditions →
                </button>
                <button type="button" onClick={() => navigate("/disclaimer")} className="text-left text-muted-foreground hover:text-primary">
                  Disclaimer →
                </button>
                <button type="button" onClick={() => navigate("/download")} className="text-left text-muted-foreground hover:text-primary">
                  Download App →
                </button>
              </div>
            </Card>
          </div>
        </div>

        {/* FAQ */}
        <Card className="p-6 border-border/80">
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2 mb-4">
            <HelpCircle className="h-5 w-5 text-primary" />
            {isHindi ? "अक्सर पूछे जाने वाले प्रश्न (FAQ)" : "Frequently Asked Questions"}
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm font-semibold">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
