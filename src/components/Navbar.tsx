import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  Gamepad2,
  Hand,
  HelpCircle,
  Home,
  Info,
  Keyboard,
  Languages,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  Type,
  User,
  Zap,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { usePWA } from "@/contexts/PWAContext";
import { useStudent } from "@/contexts/StudentContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useImmersiveMode } from "@/contexts/ImmersiveModeContext";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SettingsDialog } from "@/components/SettingsDialog";
import StudentAuthDialog from "@/components/StudentAuthDialog";
import HindiConfigModal from "@/components/hindi/HindiConfigModal";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  HindiLayoutId,
  LEGACY_LAYOUT_LIST,
  UNICODE_LAYOUT_LIST,
  getCompatibleFonts,
  getLayoutDefinition,
} from "@/lib/hindi";
import { toast } from "@/hooks/use-toast";

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/dashboard": "Overview",
  "/games": "Games",
  "/lessons": "Lessons",
  "/course": "Typing Course",
  "/practice": "Practice",
  "/typing-test": "Typing Test",
  "/typing-practice": "Typing Practice",
  "/smart-practice": "Smart Practice",
  "/fast-track": "Fast Track",
  "/progress": "Progress",
  "/leaderboard": "Leaderboard",
  "/achievements": "Achievements",
  "/keyboard-guide": "Keyboard Guide",
  "/finger-heatmap": "Finger Heatmap",
  "/error-analysis": "Error Analysis",
  "/full-history": "Full History",
  "/exam-history": "Exam History",
  "/cpct-mock": "CPCT Mock",
  "/sport-mode": "Sport Mode",
  "/advanced-lab": "Advanced Lab",
  "/profile": "Profile",
  "/pricing": "Pricing",
  "/download": "Download App",
  "/blog": "Blog",
};

const QUICK_SEARCH_ITEMS = [
  { label: "Typing Games", path: "/games", group: "Games", icon: Gamepad2 },
  { label: "Falling Words", path: "/games?game=falling-words", group: "Games", icon: Gamepad2 },
  { label: "Speed Race", path: "/games?game=speed-race", group: "Games", icon: Zap },
  { label: "Word Shooter", path: "/games?game=word-shooter", group: "Games", icon: Target },
  { label: "Space Typing", path: "/games?game=space-typing", group: "Games", icon: Gamepad2 },
  { label: "Zombie Typing", path: "/games?game=zombie-typing", group: "Games", icon: Gamepad2 },
  { label: "Word Marathon", path: "/games?game=word-marathon", group: "Games", icon: Zap },
  { label: "Dashboard", path: "/dashboard", group: "Navigation", icon: Home },
  { label: "Lessons", path: "/lessons", group: "Practice", icon: BookOpen },
  { label: "Smart Practice", path: "/smart-practice", group: "Practice", icon: Target },
  { label: "Typing Test", path: "/typing-test", group: "Practice", icon: Keyboard },
  { label: "Progress", path: "/progress", group: "Analytics", icon: TrendingUp },
  { label: "Leaderboard", path: "/leaderboard", group: "Analytics", icon: Trophy },
  { label: "Keyboard Guide", path: "/keyboard-guide", group: "Navigation", icon: Keyboard },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isHindi,
    setIsHindi,
    isHindiConfigModalOpen,
    openHindiConfigModal,
    closeHindiConfigModal,
  } = useLanguage();
  const {
    hindiConfig,
    setHindiKeyboardLayout,
    setHindiFontById,
    resetHindiConfig,
    activeSessionRunning,
  } = useFont();
  const { isStandalone } = usePWA();
  const { isLoggedIn, profile, logout } = useStudent();
  const { actualTheme, setTheme } = useTheme();
  const { isFullscreen, isFullscreenSupported, toggleFullscreen } = useImmersiveMode();

  const [activatingHindi, setActivatingHindi] = useState(false);
  const [pendingLayout, setPendingLayout] = useState<HindiLayoutId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);

  const currentLayout = getLayoutDefinition(hindiConfig.layout);
  const compatibleFonts = getCompatibleFonts(currentLayout.encoding);

  // Ctrl+K / Cmd+K global search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentCrumb = useMemo(() => {
    if (ROUTE_LABELS[location.pathname]) return ROUTE_LABELS[location.pathname];
    const segment = location.pathname.split("/").filter(Boolean)[0];
    if (!segment) return "Overview";
    return segment
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" ");
  }, [location.pathname]);

  const userInitials = useMemo(() => {
    const name = profile?.displayName?.trim() || "ST";
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
  }, [profile?.displayName]);

  const handleToggleChange = (checked: boolean) => {
    if (checked) {
      if (!hindiConfig.configured) {
        setActivatingHindi(true);
        openHindiConfigModal();
      } else {
        setIsHindi(true);
      }
    } else {
      setIsHindi(false);
    }
  };

  const handleSelectLayout = (layoutId: HindiLayoutId) => {
    if (layoutId === hindiConfig.layout) return;
    if (activeSessionRunning) {
      setPendingLayout(layoutId);
      return;
    }
    applyLayoutChange(layoutId);
  };

  const applyLayoutChange = (layoutId: HindiLayoutId) => {
    const def = getLayoutDefinition(layoutId);
    setHindiKeyboardLayout(layoutId);
    toast({
      title: `Layout changed to ${def.shortName}`,
      description: `Font & encoding automatically updated for ${def.name}.`,
    });
    setPendingLayout(null);
  };

  const handleReset = () => {
    resetHindiConfig();
    toast({
      title: "Hindi configuration reset",
      description: "Default Hindi typing preferences restored.",
    });
  };

  const handleLogout = async () => {
    await logout();
    toast({ title: "Logged out" });
    navigate("/");
  };

  const toggleTheme = () => {
    setTheme(actualTheme === "dark" ? "light" : "dark");
  };

  return (
    <>
      {isLoggedIn && profile ? (
        <header className="pwa-titlebar-header sticky top-0 z-50 h-16 border-b border-border/80 bg-card/95 backdrop-blur-sm">
          <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6">
            {/* Left: Sidebar Trigger + Breadcrumb */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
              <SidebarTrigger className="h-9 w-9 rounded-lg hover:bg-muted/80" />
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="text-muted-foreground hover:text-foreground transition-colors font-medium"
                >
                  Dashboard
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/70" />
                <span className="font-semibold text-foreground truncate max-w-[180px]">
                  {currentCrumb}
                </span>
              </nav>
            </div>

            {/* Center: Pill Search Bar */}
            <div className="flex-1 flex justify-center max-w-md">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full h-10 px-4 rounded-full bg-muted/50 hover:bg-muted/80 border border-border/80 flex items-center justify-between gap-2 text-sm text-muted-foreground transition-colors"
                aria-label="Search games, lessons, or practice"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">Search games, lessons, or practice...</span>
                </span>
                <kbd className="hidden md:inline-flex items-center px-2 py-0.5 text-[11px] font-medium text-muted-foreground bg-card border border-border/80 rounded-md shrink-0">
                  Ctrl + K
                </kbd>
              </button>
            </div>

            {/* Right: Theme Toggle + Immersive Mode + Notifications + User Profile */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Theme toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9 rounded-full text-foreground/80 hover:text-foreground hover:bg-muted/80"
                aria-label="Toggle theme"
              >
                {actualTheme === "dark" ? (
                  <Sun className="h-[18px] w-[18px]" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" />
                )}
              </Button>

              {/* Immersive Mode toggle */}
              {isFullscreenSupported && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleFullscreen}
                  className="h-9 w-9 rounded-full text-foreground/80 hover:text-foreground hover:bg-muted/80"
                  aria-label={isFullscreen ? "Exit immersive mode" : "Enter immersive mode"}
                  title={isFullscreen ? "Exit immersive mode (Esc)" : "Enter immersive mode"}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-[18px] w-[18px]" />
                  ) : (
                    <Maximize2 className="h-[18px] w-[18px]" />
                  )}
                </Button>
              )}

              {/* Notification Bell */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full relative text-foreground/80 hover:text-foreground hover:bg-muted/80"
                    aria-label="Notifications"
                  >
                    <Bell className="h-[18px] w-[18px]" />
                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">Notifications</span>
                    <span className="text-[11px] text-muted-foreground">Today</span>
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => navigate("/games")}
                      className="w-full text-left p-2.5 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <p className="text-xs font-semibold text-foreground">Daily Game Challenge</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Play 3 games with 90%+ accuracy to earn +50 points.
                      </p>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>

              <div className="hidden sm:block h-7 w-px bg-border/80 mx-0.5" />

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 hover:bg-muted/70 transition-colors outline-none"
                  >
                    <Avatar className="h-9 w-9 border border-border/80">
                      <AvatarFallback className="bg-primary/15 text-primary font-semibold text-xs">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden md:flex flex-col items-start leading-tight text-left">
                      <span className="text-sm font-semibold text-foreground max-w-[130px] truncate">
                        {profile.displayName}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                        {profile.plan === "premium" ? "Premium" : "Student"}
                        <ChevronDown className="h-3 w-3 opacity-70" />
                      </span>
                    </div>
                    <ChevronDown className="h-4 w-4 text-muted-foreground hidden sm:block ml-0.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">{profile.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
                      <p className="text-[11px] font-mono text-primary pt-0.5">{profile.studentId}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/dashboard")} className="cursor-pointer">
                    <Home className="h-4 w-4 mr-2" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/profile")} className="cursor-pointer">
                    <User className="h-4 w-4 mr-2" />
                    My Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/games")} className="cursor-pointer">
                    <Gamepad2 className="h-4 w-4 mr-2" />
                    {isHindi ? "टाइपिंग गेम्स" : "Typing Games"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/progress")} className="cursor-pointer">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    {isHindi ? "मेरी प्रगति" : "My Progress"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/finger-heatmap")} className="cursor-pointer">
                    <Hand className="h-4 w-4 mr-2" />
                    {isHindi ? "फिंगर हीटमैप" : "Finger Heatmap"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/keyboard-guide")} className="cursor-pointer">
                    <Keyboard className="h-4 w-4 mr-2" />
                    {isHindi ? "कीबोर्ड गाइड" : "Keyboard Guide"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/subscription")} className="cursor-pointer">
                    <Sparkles className="h-4 w-4 mr-2" />
                    My Subscription
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/pricing")} className="cursor-pointer">
                    <Sparkles className="h-4 w-4 mr-2" />
                    {profile.plan === "premium" ? "Manage Plan" : "Upgrade Plan"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSettingsDialogOpen(true)} className="cursor-pointer">
                    <Settings className="h-4 w-4 mr-2" />
                    {isHindi ? "सेटिंग्स" : "Settings"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <div className="flex items-center justify-between px-2 py-1.5 text-sm">
                    <span className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-muted-foreground" />
                      <span>{isHindi ? "Hindi Mode" : "English Mode"}</span>
                    </span>
                    <Switch
                      id="hindi-mode-auth"
                      checked={isHindi}
                      onCheckedChange={handleToggleChange}
                    />
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/contact")} className="cursor-pointer">
                    <HelpCircle className="h-4 w-4 mr-2" />
                    {isHindi ? "सहायता व संपर्क" : "Help & Support"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/about")} className="cursor-pointer">
                    <Info className="h-4 w-4 mr-2" />
                    {isHindi ? "हमारे बारे में" : "About Typing Master"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/privacy-policy")} className="cursor-pointer">
                    <Shield className="h-4 w-4 mr-2" />
                    {isHindi ? "गोपनीयता नीति" : "Privacy Policy"}
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <a
                      href="https://ztyperstwo.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Z Typers
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive font-medium"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    {isHindi ? "लॉग आउट" : "Logout"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>
      ) : (
        <header className="pwa-titlebar-header border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-3 sm:px-4 h-12 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 shrink-0">
              <SidebarTrigger className="h-7 w-7" />
              <div
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => navigate("/")}
              >
                <img
                  src="/icons/icon-96x96.png"
                  alt="Typing Master"
                  className="h-6 w-6 rounded-md object-cover shrink-0 shadow-sm"
                />
                <span className="text-base md:text-lg font-bold text-foreground hidden sm:block leading-none">
                  Typing Master
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap shrink-0 justify-end">
              {/* EN / HI Toggle */}
              <div className="flex items-center gap-1 rounded-full border border-border bg-background/80 px-1.5 h-7">
                <Label
                  htmlFor="hindi-mode"
                  className={`text-[11px] font-semibold cursor-pointer leading-none ${
                    !isHindi ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  EN
                </Label>
                <Switch
                  id="hindi-mode"
                  checked={isHindi}
                  onCheckedChange={handleToggleChange}
                  className="scale-75 origin-center"
                />
                <Label
                  htmlFor="hindi-mode"
                  className={`text-[11px] font-semibold cursor-pointer leading-none ${
                    isHindi ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  HI
                </Label>
              </div>

              {/* Permanent Hindi Keyboard Layout Dropdown (Visible ONLY when Hindi mode is active) */}
              {isHindi && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 border-primary/40 bg-primary/5 hover:bg-primary/10 text-xs sm:text-sm max-w-[165px] sm:max-w-[200px]"
                    >
                      <Keyboard className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate font-medium">
                        {currentLayout.shortName}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      Unicode Layouts
                    </DropdownMenuLabel>
                    {UNICODE_LAYOUT_LIST.map((layout) => (
                      <DropdownMenuItem
                        key={layout.id}
                        onClick={() => handleSelectLayout(layout.id)}
                        className="flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-sm">{layout.shortName}</span>
                        {hindiConfig.layout === layout.id && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </DropdownMenuItem>
                    ))}

                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      Legacy Layouts
                    </DropdownMenuLabel>
                    {LEGACY_LAYOUT_LIST.map((layout) => (
                      <DropdownMenuItem
                        key={layout.id}
                        onClick={() => handleSelectLayout(layout.id)}
                        className="flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-sm">{layout.shortName}</span>
                        {hindiConfig.layout === layout.id && (
                          <Check className="h-4 w-4 text-primary" />
                        )}
                      </DropdownMenuItem>
                    ))}

                    <DropdownMenuSeparator />

                    {/* Change Font Submenu */}
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="cursor-pointer">
                        <Type className="h-4 w-4 mr-2" />
                        <span>Change Font</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent className="w-52">
                        {compatibleFonts.map((font) => (
                          <DropdownMenuItem
                            key={font.id}
                            onClick={() => setHindiFontById(font.id)}
                            className="flex items-center justify-between cursor-pointer"
                          >
                            <span style={{ fontFamily: font.cssFamily }}>
                              {font.name}
                            </span>
                            {hindiConfig.fontId === font.id && (
                              <Check className="h-4 w-4 text-primary" />
                            )}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuItem
                      onClick={() => navigate("/keyboard-guide")}
                      className="cursor-pointer"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      <span>Keyboard Preview</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setActivatingHindi(false);
                        openHindiConfigModal();
                      }}
                      className="cursor-pointer"
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      <span>Hindi Typing Settings</span>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={handleReset}
                      className="cursor-pointer text-destructive focus:text-destructive"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      <span>Reset Configuration</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <Button
                size="sm"
                onClick={() => navigate("/pricing")}
                className="h-7 px-2.5 text-xs bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white border-0 hidden sm:inline-flex"
              >
                <Sparkles className="h-3 w-3 mr-1" /> Pricing
              </Button>

              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs hidden sm:inline-flex gap-1 border-primary/40 text-foreground hover:bg-primary/10 hover:text-foreground"
              >
                <a
                  href="https://ztyperstwo.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Typing Practice, Live Competitions & Performance Tracking | Z Typers"
                >
                  <Zap className="h-3 w-3 text-primary" />
                  <span>Z Typers</span>
                </a>
              </Button>

              {/* Profile Icon Dropdown (Student Login + Settings + Help + Quick Actions) */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 rounded-full shrink-0"
                    aria-label="Account and settings"
                  >
                    <User className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
                    {isHindi ? "खाता और विकल्प" : "Account & Options"}
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => setAuthDialogOpen(true)}
                    className="cursor-pointer gap-2 font-medium"
                  >
                    <User className="h-4 w-4 text-primary" />
                    <span>{isHindi ? "स्टूडेंट लॉगिन / साइन अप" : "Student Login / Sign Up"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/dashboard")} className="cursor-pointer gap-2">
                    <Home className="h-4 w-4" />
                    <span>{isHindi ? "डैशबोर्ड" : "Dashboard"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/progress")} className="cursor-pointer gap-2">
                    <TrendingUp className="h-4 w-4" />
                    <span>{isHindi ? "मेरी प्रगति" : "My Progress"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/finger-heatmap")} className="cursor-pointer gap-2">
                    <Hand className="h-4 w-4" />
                    <span>{isHindi ? "फिंगर हीटमैप" : "Finger Heatmap"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/keyboard-guide")} className="cursor-pointer gap-2">
                    <Keyboard className="h-4 w-4" />
                    <span>{isHindi ? "कीबोर्ड गाइड" : "Keyboard Guide"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/leaderboard")} className="cursor-pointer gap-2">
                    <Trophy className="h-4 w-4" />
                    <span>{isHindi ? "लीडरबोर्ड" : "Leaderboard"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setSettingsDialogOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <Settings className="h-4 w-4" />
                    <span>{isHindi ? "सेटिंग्स" : "Settings"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={toggleTheme}
                    className="cursor-pointer gap-2"
                  >
                    {actualTheme === "dark" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                    <span>
                      {actualTheme === "dark"
                        ? isHindi ? "लाइट मोड" : "Light Mode"
                        : isHindi ? "डार्क मोड" : "Dark Mode"}
                    </span>
                  </DropdownMenuItem>
                  {!isStandalone && (
                    <DropdownMenuItem
                      onClick={() => navigate("/download")}
                      className="cursor-pointer gap-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>{isHindi ? "ऐप डाउनलोड करें" : "Download App"}</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/contact")} className="cursor-pointer gap-2">
                    <HelpCircle className="h-4 w-4" />
                    <span>{isHindi ? "सहायता व संपर्क" : "Help & Support"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/about")} className="cursor-pointer gap-2">
                    <Info className="h-4 w-4" />
                    <span>{isHindi ? "हमारे बारे में" : "About Typing Master"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/privacy-policy")} className="cursor-pointer gap-2">
                    <Shield className="h-4 w-4" />
                    <span>{isHindi ? "गोपनीयता नीति" : "Privacy Policy"}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer gap-2 sm:hidden">
                    <a
                      href="https://ztyperstwo.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Zap className="h-4 w-4 text-primary" />
                      <span>Z Typers</span>
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate("/pricing")}
                    className="cursor-pointer gap-2 sm:hidden"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{isHindi ? "प्राइसिंग" : "Pricing"}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>
      )}

      {/* Controlled Auth & Settings Dialogs triggered from Profile Dropdown */}
      <StudentAuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} hideTrigger />
      <SettingsDialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen} hideTrigger />

      {/* Command Search Dialog (Ctrl + K) */}
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="Search games, lessons, or practice..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {["Games", "Practice", "Analytics", "Navigation"].map((group) => (
            <CommandGroup key={group} heading={group}>
              {QUICK_SEARCH_ITEMS.filter((item) => item.group === group).map((item) => (
                <CommandItem
                  key={item.path}
                  onSelect={() => {
                    setSearchOpen(false);
                    navigate(item.path);
                  }}
                  className="cursor-pointer gap-2.5"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>

      {/* Hindi Typing Configuration Modal */}
      <HindiConfigModal
        open={isHindiConfigModalOpen}
        activatingHindi={activatingHindi}
        onOpenChange={(open) => {
          if (!open) {
            closeHindiConfigModal();
            setActivatingHindi(false);
          }
        }}
      />

      {/* Layout Change Confirmation when typing session is active */}
      <AlertDialog
        open={pendingLayout !== null}
        onOpenChange={(open) => !open && setPendingLayout(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change Hindi Keyboard Layout?</AlertDialogTitle>
            <AlertDialogDescription>
              A typing session is currently active. Changing to{" "}
              <strong>
                {pendingLayout ? getLayoutDefinition(pendingLayout).name : ""}
              </strong>{" "}
              will update your key mappings and finger guidance immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingLayout(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingLayout && applyLayoutChange(pendingLayout)}
            >
              Change Layout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default Navbar;
