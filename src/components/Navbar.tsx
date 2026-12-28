import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronDown,
  Download,
  Keyboard,
  Languages,
  RotateCcw,
  Settings,
  Sparkles,
  Type,
  Check,
  Eye,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFont } from "@/contexts/FontContext";
import { usePWA } from "@/contexts/PWAContext";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SettingsDialog } from "@/components/SettingsDialog";
import StudentAuthDialog from "@/components/StudentAuthDialog";
import HindiConfigModal from "@/components/hindi/HindiConfigModal";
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

const Navbar = () => {
  const navigate = useNavigate();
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

  const [activatingHindi, setActivatingHindi] = useState(false);
  const [pendingLayout, setPendingLayout] = useState<HindiLayoutId | null>(null);

  const currentLayout = getLayoutDefinition(hindiConfig.layout);
  const compatibleFonts = getCompatibleFonts(currentLayout.encoding);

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

  return (
    <>
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <SidebarTrigger />
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => navigate("/")}
            >
              <Keyboard className="h-6 w-6 text-primary" />
              <span className="text-lg md:text-2xl font-bold text-foreground hidden sm:block">
                Typing Master
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            {/* EN / HI Toggle */}
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-2 py-1">
              <Label
                htmlFor="hindi-mode"
                className={`text-xs font-semibold cursor-pointer ${
                  !isHindi ? "text-primary" : "text-muted-foreground"
                }`}
              >
                EN
              </Label>
              <Switch
                id="hindi-mode"
                checked={isHindi}
                onCheckedChange={handleToggleChange}
              />
              <Label
                htmlFor="hindi-mode"
                className={`text-xs font-semibold cursor-pointer ${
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

            {!isStandalone && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/download")}
                className="gap-1.5 hidden sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5 text-primary" />
                <span className="hidden md:inline">Download App</span>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => navigate("/pricing")}
              className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:opacity-90 text-white border-0 hidden md:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" /> Pricing
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              aria-label="Learn Hindi Typing"
              className="hidden lg:inline-flex"
            >
              <a
                href="https://typingmaster10.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                title="Learn Hindi Typing"
              >
                <Languages className="h-4 w-4" />
                <span className="hidden xl:inline ml-1">Learn Hindi Typing</span>
              </a>
            </Button>
            <StudentAuthDialog />
            <SettingsDialog />
          </div>
        </div>
      </header>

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
