import React, { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Keyboard, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useFont } from '@/contexts/FontContext';
import { useStudent } from '@/contexts/StudentContext';
import {
  HindiLayoutId,
  LEGACY_LAYOUT_LIST,
  UNICODE_LAYOUT_LIST,
  getCompatibleFonts,
  getEncodingLabel,
  getFontCssFamily,
  getLayoutDefinition,
  useHindiTypingInput,
} from '@/lib/hindi';
import VirtualHindiKeyboard from './VirtualHindiKeyboard';

interface HindiConfigModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** True when opened specifically by clicking EN -> HI toggle */
  activatingHindi?: boolean;
}

export const HindiConfigModal: React.FC<HindiConfigModalProps> = ({
  open,
  onOpenChange,
  activatingHindi = false,
}) => {
  const { setIsHindi, isHindi } = useLanguage();
  const { hindiConfig, updateHindiConfig } = useFont();
  const { isLoggedIn, saveHindiPreferences } = useStudent();

  const [selectedLayout, setSelectedLayout] = useState<HindiLayoutId>(hindiConfig.layout);
  const [selectedFontId, setSelectedFontId] = useState<string>(hindiConfig.fontId);
  const [showVirtualKeyboard, setShowVirtualKeyboard] = useState<boolean>(
    hindiConfig.showVirtualKeyboard
  );
  const [showFingerGuidance, setShowFingerGuidance] = useState<boolean>(
    hindiConfig.showFingerGuidance
  );
  const [rememberPreferences, setRememberPreferences] = useState<boolean>(
    hindiConfig.rememberPreferences
  );
  const [testText, setTestText] = useState<string>('');
  const [activeCode, setActiveCode] = useState<string>('');
  const testInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSelectedLayout(hindiConfig.layout);
      setSelectedFontId(hindiConfig.fontId);
      setShowVirtualKeyboard(hindiConfig.showVirtualKeyboard);
      setShowFingerGuidance(hindiConfig.showFingerGuidance);
      setRememberPreferences(hindiConfig.rememberPreferences);
      setTestText('');
    }
  }, [open, hindiConfig]);

  const layoutDef = getLayoutDefinition(selectedLayout);
  const compatibleFonts = getCompatibleFonts(layoutDef.encoding);

  const handleLayoutChange = (nextLayout: HindiLayoutId) => {
    setSelectedLayout(nextLayout);
    const nextDef = getLayoutDefinition(nextLayout);
    const nextFonts = getCompatibleFonts(nextDef.encoding);
    if (!nextFonts.some((f) => f.id === selectedFontId)) {
      setSelectedFontId(nextDef.defaultFont);
    }
    setTestText('');
    resetComposition();
  };

  const { handleKeyDown, handleChange, insertVirtualKey, resetComposition } =
    useHindiTypingInput({
      enabled: open,
      layoutId: selectedLayout,
      value: testText,
      onChange: setTestText,
      onKeyFeedback: (code) => {
        setActiveCode(code);
        setTimeout(() => setActiveCode(''), 180);
      },
    });

  const handleSave = () => {
    const newConfig = {
      layout: selectedLayout,
      fontId: selectedFontId,
      encoding: layoutDef.encoding,
      showVirtualKeyboard,
      showFingerGuidance,
      virtualKeyboardMode: showVirtualKeyboard ? ('both' as const) : ('hidden' as const),
      rememberPreferences,
      configured: true,
    };
    updateHindiConfig(newConfig);
    setIsHindi(true);

    if (isLoggedIn && rememberPreferences) {
      saveHindiPreferences({
        language: 'hi',
        layout: newConfig.layout,
        fontId: newConfig.fontId,
        encoding: newConfig.encoding,
        showVirtualKeyboard: newConfig.showVirtualKeyboard,
        showFingerGuidance: newConfig.showFingerGuidance,
        virtualKeyboardMode: newConfig.virtualKeyboardMode,
      });
    }
    onOpenChange(false);
  };

  const handleCancel = () => {
    // If user was trying to switch EN -> HI for the first time, restore EN
    if (activatingHindi && !isHindi) {
      setIsHindi(false);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? handleCancel() : onOpenChange(o))}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl sm:text-2xl">
            <Keyboard className="h-6 w-6 text-primary" />
            Configure Hindi Typing
          </DialogTitle>
          <DialogDescription>
            Select your preferred Hindi keyboard layout and compatible font. Type Hindi directly
            using your English keyboard — no OS language pack required.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Layout & Font Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="hindi-layout-select" className="font-semibold">
                Keyboard Layout
              </Label>
              <Select
                value={selectedLayout}
                onValueChange={(v) => handleLayoutChange(v as HindiLayoutId)}
              >
                <SelectTrigger id="hindi-layout-select">
                  <SelectValue placeholder="Select Hindi layout" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Unicode Layouts</SelectLabel>
                    {UNICODE_LAYOUT_LIST.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Legacy Layouts & Encodings</SelectLabel>
                    {LEGACY_LAYOUT_LIST.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hindi-font-select" className="font-semibold">
                Compatible Font
              </Label>
              <Select value={selectedFontId} onValueChange={setSelectedFontId}>
                <SelectTrigger id="hindi-font-select">
                  <SelectValue placeholder="Select compatible font" />
                </SelectTrigger>
                <SelectContent>
                  {compatibleFonts.map((f) => (
                    <SelectItem
                      key={f.id}
                      value={f.id}
                      style={{ fontFamily: f.cssFamily }}
                    >
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Selected Layout Information */}
          <div className="rounded-lg border border-border bg-muted/40 p-3 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Info className="h-4 w-4 text-primary shrink-0" />
              <span className="font-semibold text-sm">{layoutDef.name}</span>
              <span className="text-xs text-muted-foreground">({layoutDef.nameHi})</span>
              <Badge variant="secondary" className="text-[11px]">
                {getEncodingLabel(layoutDef.encoding)}
              </Badge>
              {layoutDef.verified && (
                <Badge className="bg-success/15 text-success border-success/30 text-[11px]" variant="outline">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{layoutDef.description}</p>
            <div className="flex flex-wrap gap-1 mt-0.5">
              {layoutDef.examSupport.map((ex) => (
                <Badge key={ex} variant="outline" className="text-[10px]">
                  {ex}
                </Badge>
              ))}
            </div>
          </div>

          {/* Live Typing Test Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="hindi-config-test" className="font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Live Hindi Typing Test
              </Label>
              <span className="text-[11px] text-muted-foreground">
                {layoutDef.useComposition
                  ? 'Try typing: namaste bharat'
                  : 'Press keys on your English keyboard to test'}
              </span>
            </div>
            <input
              ref={testInputRef}
              id="hindi-config-test"
              type="text"
              value={testText}
              onKeyDown={handleKeyDown}
              onChange={handleChange}
              spellCheck={false}
              autoComplete="off"
              placeholder={
                layoutDef.useComposition
                  ? 'Type "namaste" to see नमस्ते...'
                  : 'यहाँ टाइप करके टेस्ट करें...'
              }
              className="w-full rounded-lg border-2 border-primary/40 bg-background px-4 py-2.5 text-lg focus:border-primary focus:outline-none"
              style={{ fontFamily: getFontCssFamily(selectedFontId) }}
            />
          </div>

          {/* Interactive Keyboard Preview */}
          <VirtualHindiKeyboard
            layoutId={selectedLayout}
            fontId={selectedFontId}
            mode="both"
            showFingerGuidance={showFingerGuidance}
            activeKeyCode={activeCode}
            compact
            showControls
            onKeyPress={(char, code) => {
              insertVirtualKey(char, code, testInputRef.current);
              testInputRef.current?.focus();
            }}
          />

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="opt-virtual-kb" className="text-xs font-medium cursor-pointer">
                Show Virtual Keyboard
              </Label>
              <Switch
                id="opt-virtual-kb"
                checked={showVirtualKeyboard}
                onCheckedChange={setShowVirtualKeyboard}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="opt-finger-guide" className="text-xs font-medium cursor-pointer">
                Finger Guidance
              </Label>
              <Switch
                id="opt-finger-guide"
                checked={showFingerGuidance}
                onCheckedChange={setShowFingerGuidance}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="opt-remember" className="text-xs font-medium cursor-pointer">
                Remember Preferences
              </Label>
              <Switch
                id="opt-remember"
                checked={rememberPreferences}
                onCheckedChange={setRememberPreferences}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} className="gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            Save &amp; Start Typing
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HindiConfigModal;
