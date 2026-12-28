import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CheckCircle2,
  Chrome,
  Copy,
  Download,
  ExternalLink,
  Gamepad2,
  GraduationCap,
  Info,
  Keyboard,
  Laptop,
  Languages,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  WifiOff,
  AlertCircle,
} from "lucide-react";
import { usePWA } from "@/contexts/PWAContext";
import {
  PLATFORM_LIST,
  PlatformId,
  getPlatformMeta,
  getPublicDownloadUrl,
} from "@/lib/pwa";
import MobileQRCode from "@/components/pwa/MobileQRCode";
import { toast } from "@/hooks/use-toast";

const PLATFORM_ICONS: Record<PlatformId, typeof Monitor> = {
  windows: Monitor,
  macos: Laptop,
  linux: Laptop,
  android: Smartphone,
  ios: Tablet,
  chromebook: Chrome,
  unknown: Monitor,
};

function getInstructionsForPlatform(platform: PlatformId, browser: string): string[] {
  switch (platform) {
    case "windows":
      if (browser === "edge") {
        return [
          "Click the Install App button above if shown.",
          "Or click the App available icon inside the Edge address bar (top right).",
          "Alternatively open Edge menu (⋯) → Apps → Install this site as an app.",
          "Confirm by clicking Install. Typing Master will open as a standalone window and can be pinned to your Start Menu or Taskbar.",
        ];
      }
      return [
        "Click the Install App button above if available in your browser.",
        "Or click the Install icon in the right side of the Chrome / Brave address bar.",
        "Alternatively open Browser menu (⋮) → Save and share / Cast, save, and share → Install Typing Master.",
        "Launch it anytime from your Start Menu or Desktop shortcut.",
      ];
    case "android":
      return [
        "Open this page in Google Chrome, Samsung Internet, Edge, or Brave.",
        "Tap Install App above when the browser exposes the install prompt.",
        "Or tap the browser menu (⋮) → Add to Home screen / Install app.",
        "Confirm installation. Typing Master will appear on your Home Screen and launch full-screen.",
      ];
    case "ios":
      return [
        "Open Typing Master in Safari on your iPhone or iPad.",
        "Tap the Share button (square with an upward arrow) in the Safari toolbar.",
        "Scroll down and tap Add to Home Screen.",
        "Confirm the application name (Typing Master) and tap Add.",
        "Launch Typing Master from your Home Screen for an app-like experience.",
      ];
    case "macos":
      if (browser === "safari") {
        return [
          "In Safari on macOS Sonoma (14+) or newer, open the File menu in the top bar.",
          "Click Add to Dock…",
          "Confirm the name Typing Master and click Add.",
          "Launch Typing Master directly from your Dock or Launchpad.",
        ];
      }
      return [
        "In Google Chrome, Edge, or Brave, click the Install icon in the address bar (or the button above).",
        "Click Install to add Typing Master to your Applications / Chrome Apps folder.",
        "If using Safari 14+, open File → Add to Dock instead.",
      ];
    case "linux":
      return [
        "Open this page in Google Chrome, Chromium, Microsoft Edge, or Brave.",
        "Click Install App above when available, or click the install icon in the address bar.",
        "Alternatively open the browser menu (⋮) → Install Typing Master.",
        "Note: Typing Master installs as a Progressive Web App (no DEB, RPM, or AppImage package is required).",
      ];
    case "chromebook":
      return [
        "Open Typing Master in Google Chrome on your Chromebook.",
        "Click Install App above or the install icon inside the address bar.",
        "Pin Typing Master to your Shelf for one-click access from ChromeOS.",
      ];
    default:
      return [
        "Open Typing Master in a compatible browser such as Google Chrome, Microsoft Edge, Brave, or Safari.",
        "Use the browser menu option for Install App or Add to Home Screen.",
      ];
  }
}

const FEATURES = [
  { icon: Keyboard, title: "English Typing Practice", desc: "Timed tests, WPM tracking, accuracy, and structured QWERTY drills." },
  { icon: Languages, title: "Hindi Typing Engine", desc: "7 verified layouts (InScript, InScript 2, Remington GAIL/CBI, Phonetic, Kruti Dev, DevLys) — no OS keyboard pack required." },
  { icon: GraduationCap, title: "Structured Courses", desc: "Beginner to advanced typing lessons tailored to your active layout." },
  { icon: ShieldCheck, title: "Advanced Exam Mode", desc: "CPCT, SSC, BSF, UPSSSC & High Court practice passages with timed rules." },
  { icon: Sparkles, title: "Smart Practice", desc: "Targeted drills based on your frequently missed keys." },
  { icon: Gamepad2, title: "Typing Games", desc: "Build speed and rhythm with interactive word games." },
  { icon: TrendingUp, title: "Performance Reports", desc: "Charts, history, accuracy analysis, and separate EN/HI stats." },
  { icon: WifiOff, title: "Offline Practice Shell", desc: "Cached app shell, keyboard mappings, and static practice work offline." },
  { icon: RefreshCw, title: "Automatic Updates", desc: "Safe background updates with a one-click Update Now banner." },
];

const FAQS = [
  {
    q: "What is Typing Master PWA?",
    a: "A Progressive Web App (PWA) lets you install Typing Master directly from your browser onto your desktop or phone. It launches in its own window without browser clutter and uses minimal storage.",
  },
  {
    q: "Is installation required to use Typing Master?",
    a: "No. Every feature works right inside your browser. Installing is optional and gives you faster launch access from your Start Menu, Dock, Shelf, or Home Screen.",
  },
  {
    q: "How do I install it on Windows?",
    a: "Open Typing Master in Microsoft Edge, Google Chrome, or Brave on Windows 10/11 and click Install App (or use the install icon in the address bar).",
  },
  {
    q: "How do I install it on Android?",
    a: "Open Typing Master in Chrome, Samsung Internet, Edge, or Brave on Android, tap Install App, or choose Add to Home screen from the browser menu.",
  },
  {
    q: "How do I install it on iPhone or iPad?",
    a: "Open Typing Master in Safari, tap the Share button, scroll to Add to Home Screen, and tap Add. Apple does not allow a one-click install API on iOS/iPadOS.",
  },
  {
    q: "Can I practice without internet?",
    a: "Yes, after your first visit while online, the app shell, cached typing lessons, English/Hindi keyboard engines, virtual keyboard, and local preferences remain available offline. Account login, payments, and live cloud sync require internet.",
  },
  {
    q: "Does Hindi typing require additional keyboard software?",
    a: "No. Typing Master includes an integrated browser-based Hindi keyboard mapping engine that works even when your OS keyboard is set to English US.",
  },
  {
    q: "Will my typing progress remain saved?",
    a: "Yes. Your progress, settings, and Hindi layout preferences are stored locally in your browser/app and queued via IndexedDB when offline.",
  },
  {
    q: "How does the application update?",
    a: "Updates download in the background via our service worker. When a new version is ready, a compact banner appears with Update Now and Later options so active typing sessions are never interrupted.",
  },
  {
    q: "How do I uninstall the application?",
    a: "On Windows/macOS/Linux, open the app window menu (⋮) and select Uninstall Typing Master (or remove it from your OS settings). On Android/iPhone, press and hold the icon on your Home Screen and tap Uninstall / Remove App.",
  },
  {
    q: "Why is the Install button unavailable?",
    a: "Some browsers (like Firefox desktop, iOS Safari, or in-app browsers) do not expose a programmatic install prompt. Use the manual steps shown for your platform or open Typing Master in Chrome, Edge, or Safari.",
  },
];

const DownloadApp = () => {
  const navigate = useNavigate();
  const {
    platformInfo,
    installStatus,
    canPromptInstall,
    isStandalone,
    triggerInstall,
    isOnline,
  } = usePWA();

  const initialPlatform: PlatformId =
    platformInfo.platform === "unknown" ? "windows" : platformInfo.platform;
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(initialPlatform);

  const selectedMeta = getPlatformMeta(selectedPlatform);
  const SelectedIcon = PLATFORM_ICONS[selectedPlatform];
  const isViewingCurrentPlatform =
    platformInfo.platform === selectedPlatform ||
    (platformInfo.platform === "unknown" && selectedPlatform === "windows");

  const instructions = getInstructionsForPlatform(selectedPlatform, platformInfo.browser);
  const downloadUrl = getPublicDownloadUrl();

  const handleInstallClick = async () => {
    if (canPromptInstall && isViewingCurrentPlatform) {
      const outcome = await triggerInstall();
      if (outcome === "accepted") {
        toast({
          title: "Installation started",
          description: "Follow your browser prompt to complete installing Typing Master.",
        });
      } else if (outcome === "dismissed") {
        toast({
          title: "Installation dismissed",
          description: "You can install Typing Master anytime from this page or your browser menu.",
        });
      }
      return;
    }

    // Guide user cleanly to the exact 1-step browser install menu when native prompt isn't exposed yet
    const instructionsEl = document.getElementById("install-instructions");
    instructionsEl?.scrollIntoView({ behavior: "smooth", block: "center" });
    toast({
      title: `Install on ${selectedMeta.shortLabel}`,
      description:
        selectedPlatform === "ios"
          ? "Tap Share → Add to Home Screen in Safari."
          : "Click the App Available / Install icon in your browser address bar, or follow the steps below.",
    });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(downloadUrl);
      toast({ title: "Link copied", description: downloadUrl });
    } catch {
      toast({ title: "Could not copy link", description: downloadUrl, variant: "destructive" });
    }
  };

  const statusBadge = () => {
    if (isStandalone || installStatus === "standalone") {
      return (
        <Badge className="bg-success/15 text-success border-success/30 gap-1" variant="outline">
          <CheckCircle2 className="h-3.5 w-3.5" /> Running as Installed App
        </Badge>
      );
    }
    if (installStatus === "installed") {
      return (
        <Badge className="bg-success/15 text-success border-success/30 gap-1" variant="outline">
          <CheckCircle2 className="h-3.5 w-3.5" /> Installed
        </Badge>
      );
    }
    if (canPromptInstall) {
      return (
        <Badge className="bg-primary/15 text-primary border-primary/30 gap-1" variant="outline">
          <Download className="h-3.5 w-3.5" /> Ready to Install
        </Badge>
      );
    }
    if (selectedPlatform === "ios" || platformInfo.isIOS) {
      return (
        <Badge variant="secondary" className="gap-1">
          <Info className="h-3.5 w-3.5" /> Manual Install via Safari Share
        </Badge>
      );
    }
    if (installStatus === "unsupported" && isViewingCurrentPlatform) {
      return (
        <Badge variant="outline" className="border-amber-500/40 text-amber-600 gap-1">
          <AlertCircle className="h-3.5 w-3.5" /> Browser Menu / Compatible Browser Required
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="gap-1">
        <Info className="h-3.5 w-3.5" /> Install via Browser Menu
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Download Typing Master — Install App for Windows, Android, iPhone, Mac & Linux"
        description="Install Typing Master as a fast standalone Progressive Web App (PWA) on Windows, macOS, Linux, Chromebook, Android, iPhone & iPad. Practice English & Hindi typing offline."
        keywords="download typing master, install typing master app, typing master pwa, typing master for windows, typing master android"
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Download App", path: "/download" }]}
      />
      <Navbar />

      <main className="container mx-auto px-4 py-8 sm:py-12 flex-1 space-y-12 max-w-6xl">
        {/* ========== HERO SECTION ========== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
            <div className="flex flex-wrap items-center gap-2 justify-center lg:justify-start">
              {statusBadge()}
              {!isOnline && (
                <Badge variant="outline" className="border-amber-500/40 text-amber-600 gap-1">
                  <WifiOff className="h-3 w-3" /> Offline
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-4 justify-center lg:justify-start">
              <img
                src="/icons/icon-192x192.png"
                alt="Typing Master App Icon"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-md border border-border bg-card p-1"
              />
              <div className="text-left">
                <h1 className="text-3xl sm:text-4xl font-bold text-foreground leading-tight">
                  {selectedMeta.heading}
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground mt-1">
                  Learn, practice and master typing on any device.
                </p>
              </div>
            </div>

            <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs sm:text-sm">
              <SelectedIcon className="h-4 w-4 text-primary" />
              <span>
                Your device: <strong>{platformInfo.osDetail}</strong> ·{" "}
                <strong>{platformInfo.browserLabel}</strong>
              </span>
              {platformInfo.uncertain && (
                <span className="text-muted-foreground">(Select your platform below if needed)</span>
              )}
            </div>

            {/* Standalone Running Banner */}
            {isStandalone ? (
              <Card className="border-success/40 bg-success/5">
                <CardContent className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-success font-medium text-sm">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>Typing Master is running as an installed app.</span>
                  </div>
                  <Button onClick={() => navigate("/typing-test")} size="sm">
                    Start Typing
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start pt-1">
                <Button size="lg" onClick={handleInstallClick} className="gap-2 text-base px-6">
                  <Download className="h-5 w-5" />
                  {canPromptInstall && isViewingCurrentPlatform
                    ? `Install for ${selectedMeta.shortLabel}`
                    : `Install Now (${selectedMeta.shortLabel})`}
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate("/typing-test")}
                  className="gap-2"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Web Version
                </Button>

                <Button size="lg" variant="outline" onClick={handleCopyLink} className="gap-2">
                  <Copy className="h-4 w-4" />
                  Copy Link
                </Button>
              </div>
            )}

            <p className="text-xs text-muted-foreground">{selectedMeta.installNote}</p>
          </div>

          {/* App Preview Card */}
          <div className="lg:col-span-5">
            <Card className="border-2 border-border shadow-xl overflow-hidden bg-card">
              <div className="bg-muted/60 px-4 py-2.5 flex items-center justify-between border-b border-border">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Typing Master · Standalone Preview
                </span>
              </div>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/icons/icon-96x96.png"
                    alt="Preview Icon"
                    className="w-10 h-10 rounded-xl border border-border"
                  />
                  <div>
                    <p className="font-bold text-sm text-foreground">Typing Master</p>
                    <p className="text-xs text-muted-foreground">English &amp; Hindi · PWA</p>
                  </div>
                </div>
                <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-1.5 text-sm">
                  <p className="font-mono text-xs text-muted-foreground">English Practice</p>
                  <p className="text-foreground">The quick brown fox jumps over the lazy dog.</p>
                </div>
                <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-1.5 text-sm">
                  <p className="font-mono text-xs text-muted-foreground">Hindi Practice (Remington GAIL / InScript)</p>
                  <p className="text-foreground" style={{ fontFamily: '"Noto Sans Devanagari", Mangal, sans-serif' }}>
                    अभ्यास से ही टाइपिंग में निपुणता आती है।
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ========== AUTOMATIC PLATFORM PICKER ========== */}
        <section className="space-y-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">Choose Your Platform</h2>
            <p className="text-sm text-muted-foreground">
              Select any device below to view verified installation steps and browser requirements.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {PLATFORM_LIST.map((p) => {
              const Icon = PLATFORM_ICONS[p.id];
              const isSelected = selectedPlatform === p.id;
              const isRecommended = platformInfo.platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlatform(p.id)}
                  className={`relative rounded-xl border p-3.5 text-center transition-all flex flex-col items-center gap-2 ${
                    isSelected
                      ? "border-primary bg-primary/10 ring-1 ring-primary shadow-sm"
                      : "border-border bg-card hover:bg-muted/50"
                  }`}
                >
                  {isRecommended && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[9px] font-semibold text-primary-foreground">
                      Recommended
                    </span>
                  )}
                  <Icon className={`h-6 w-6 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-xs font-semibold text-foreground">{p.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ========== PLATFORM INSTRUCTIONS & COMPATIBILITY ========== */}
        <section id="install-instructions" className="grid grid-cols-1 lg:grid-cols-3 gap-6 scroll-mt-24">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SelectedIcon className="h-5 w-5 text-primary" />
                How to Install on {selectedMeta.label}
              </CardTitle>
              <CardDescription>{selectedMeta.tagline}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isViewingCurrentPlatform && installStatus === "unsupported" && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 flex gap-2">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Your current browser may not support direct app installation.
                    </p>
                    <p className="text-xs mt-1">
                      Open this link in Google Chrome, Microsoft Edge, Brave, or Safari for the best installation experience.
                    </p>
                  </div>
                </div>
              )}

              <ol className="space-y-3">
                {instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary font-bold text-xs">
                      {idx + 1}
                    </span>
                    <span className="text-foreground pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-muted-foreground">{selectedMeta.requirements}</p>
              <div>
                <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-2">
                  Compatible Browsers
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMeta.compatibleBrowsers.map((b) => (
                    <Badge key={b} variant="secondary">
                      {b}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-border text-xs text-muted-foreground space-y-1">
                <p>• Runs in standalone app mode</p>
                <p>• Works with HTTPS security</p>
                <p>• Uses minimal browser storage</p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ========== FEATURE HIGHLIGHTS ========== */}
        <section className="space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">What&apos;s Included</h2>
            <p className="text-sm text-muted-foreground">
              Every feature from the web app, ready in a clean standalone window.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-foreground">{f.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">{f.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* ========== MOBILE QR CODE ========== */}
        <section>
          <MobileQRCode />
        </section>

        {/* ========== FAQ ========== */}
        <section className="max-w-3xl mx-auto space-y-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">Frequently Asked Questions</h2>
          </div>
          <Card>
            <CardContent className="p-4 sm:p-6">
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((item, idx) => (
                  <AccordionItem key={idx} value={`faq-${idx}`}>
                    <AccordionTrigger className="text-left text-sm font-semibold">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-muted-foreground">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default DownloadApp;
