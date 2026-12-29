import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, ArrowRight, Clock, Crown } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';

export function UsageLimitModal() {
  const navigate = useNavigate();
  const { limitModalState, closeLimitModal, plans } = useSubscription();

  if (!limitModalState) return null;

  const { featureName, planName, limit, used, remaining, resetAt, reason, planId } = limitModalState;
  const pct = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 100;
  const upgradePlans = plans.filter(
    (p) => p.isActive && !p.isArchived && p.isVisible && !p.isFreeTier && p.id !== planId
  );

  const heading =
    reason === 'expired'
      ? 'Subscription Expired'
      : reason === 'disabled'
      ? `${featureName} Requires an Upgrade`
      : `Daily Limit Reached — ${featureName}`;

  const resetLabel = resetAt
    ? new Date(resetAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Next billing cycle';

  return (
    <Dialog open={Boolean(limitModalState)} onOpenChange={(open) => !open && closeLimitModal()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <DialogTitle className="text-xl">{heading}</DialogTitle>
          <DialogDescription>
            {reason === 'disabled'
              ? `${featureName} is not included in your current ${planName} plan. Your saved progress is always safe.`
              : `You have used ${used} of your ${limit ?? 0} available quota on the ${planName} plan. Your existing typing progress will never be deleted.`}
          </DialogDescription>
        </DialogHeader>

        {limit != null && limit > 0 && (
          <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Quota Usage</span>
              <Badge variant="secondary" className="text-[11px]">
                {used} / {limit} used
              </Badge>
            </div>
            <Progress value={pct} className="h-2" />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Remaining: {remaining ?? 0}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> Resets {resetLabel}
              </span>
            </div>
          </div>
        )}

        {upgradePlans.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Available Upgrades
            </p>
            <div className="grid gap-2">
              {upgradePlans.slice(0, 2).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    closeLimitModal();
                    navigate(`/checkout?plan=${p.id}`);
                  }}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/5"
                >
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Crown className="h-3.5 w-3.5 text-amber-500" />
                      {p.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{p.tagline}</p>
                  </div>
                  <span className="text-sm font-bold text-primary">₹{p.sellingPriceMonthly}/mo</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={closeLimitModal}>
            Maybe Later
          </Button>
          <Button
            onClick={() => {
              closeLimitModal();
              navigate('/pricing');
            }}
            className="gap-1.5"
          >
            Compare Plans <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
