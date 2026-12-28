import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from '@/components/ui/button';
import { Check, Copy, Share2, Smartphone } from 'lucide-react';
import { getPublicDownloadUrl } from '@/lib/pwa';
import { toast } from '@/hooks/use-toast';

export const MobileQRCode: React.FC = () => {
  const downloadUrl = getPublicDownloadUrl();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(downloadUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [downloadUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(downloadUrl);
      setCopied(true);
      toast({ title: 'Link copied', description: downloadUrl });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy failed', description: downloadUrl, variant: 'destructive' });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Install Typing Master',
          text: 'Install Typing Master on your phone to practice English & Hindi typing.',
          url: downloadUrl,
        });
      } catch {
        // user cancelled share
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 flex flex-col md:flex-row items-center gap-6">
      <div className="shrink-0 bg-white p-3 rounded-xl border border-border shadow-sm">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="QR code to install Typing Master on mobile"
            className="w-40 h-40 sm:w-44 sm:h-44 object-contain"
          />
        ) : (
          <div className="w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center text-xs text-muted-foreground">
            Generating QR...
          </div>
        )}
      </div>

      <div className="flex-1 text-center md:text-left space-y-3">
        <div className="inline-flex items-center gap-2 text-primary font-semibold text-sm">
          <Smartphone className="h-4 w-4" /> Mobile Installation
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          Install Typing Master on your phone
        </h2>
        <p className="text-sm text-muted-foreground max-w-md">
          Scan this QR code with your Android phone or iPhone camera to open the installation page directly in your mobile browser.
        </p>
        <p className="text-xs font-mono text-muted-foreground break-all bg-muted/60 rounded-md px-3 py-1.5 inline-block">
          {downloadUrl}
        </p>
        <div className="flex flex-wrap gap-2 justify-center md:justify-start pt-1">
          <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Link'}
          </Button>
          <Button size="sm" onClick={handleShare} className="gap-1.5">
            <Share2 className="h-4 w-4" /> Share Link
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MobileQRCode;
