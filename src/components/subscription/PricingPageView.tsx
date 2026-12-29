import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Check,
  Clock,
  Copy,
  Crown,
  Gamepad2,
  Gem,
  Gift,
  Headphones,
  Keyboard,
  Rocket,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/hooks/use-toast';
import {
  buildComparisonMatrix,
  calculateSubscriptionPrice,
  formatEntitlementDisplay,
  isOfferActive,
  type BillingDuration,
  type Coupon,
  type FeatureDefinition,
  type PlanEntitlement,
  type PricingPageSettings,
  type SubscriptionPlan,
  type UserSubscription,
} from '@/lib/subscription';
import { cn } from '@/lib/utils';

export interface PricingPageViewProps {
  plans: SubscriptionPlan[];
  durations: BillingDuration[];
  features: FeatureDefinition[];
  entitlements: PlanEntitlement[];
  coupons: Coupon[];
  settings: PricingPageSettings;
  currentSubscription?: UserSubscription | null;
  currentPlanId?: string;
  onSelectPlan: (planId: string, durationId: string, months: number) => void;
  previewMode?: boolean;
  forcedDurationId?: string;
}

function renderPlanIcon(icon: string, className = 'h-6 w-6') {
  switch (icon) {
    case 'rocket':
      return <Rocket className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'keyboard':
      return <Keyboard className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    default:
      return <Zap className={className} />;
  }
}

function renderSectionIcon(icon: string, className = 'h-5 w-5') {
  switch (icon) {
    case 'zap':
      return <Zap className={className} />;
    case 'bar-chart':
      return <BarChart3 className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'headphones':
      return <Headphones className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

function useCountdown(expiresAt?: string | null): string | null {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!expiresAt) {
      setLabel(null);
      return;
    }
    const update = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setLabel(null);
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setLabel(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  return label;
}

function OfferBanner({
  title,
  description,
  couponCode,
  expiresAt,
  bannerColor,
}: {
  title: string;
  description: string;
  couponCode?: string;
  expiresAt?: string | null;
  bannerColor: string;
}) {
  const countdown = useCountdown(expiresAt);

  const copyCoupon = async () => {
    if (!couponCode) return;
    try {
      await navigator.clipboard.writeText(couponCode);
      toast({ title: 'Coupon copied!', description: `Use ${couponCode} at checkout.` });
    } catch {
      toast({ title: 'Coupon code', description: couponCode });
    }
  };

  return (
    <div
      className={cn(
        'mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-3 rounded-full bg-gradient-to-r px-5 py-2.5 text-white shadow-lg',
        bannerColor || 'from-violet-600 via-purple-600 to-indigo-600'
      )}
    >
      <div className="flex items-center gap-2 text-sm font-bold">
        <Gift className="h-4 w-4 shrink-0 text-amber-300" />
        <span>{title}</span>
      </div>
      {description && (
        <>
          <span className="hidden h-4 w-px bg-white/30 sm:inline-block" />
          <span className="text-xs font-medium text-white/95 sm:text-sm">{description}</span>
        </>
      )}
      {couponCode && (
        <button
          type="button"
          onClick={copyCoupon}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm transition hover:bg-white/30"
        >
          <Tag className="h-3 w-3" />
          <span className="font-mono">{couponCode}</span>
          <Copy className="h-3 w-3" />
        </button>
      )}
      {countdown && (
        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold">
          <Clock className="h-3 w-3 text-amber-300" />
          Ends in {countdown}
        </span>
      )}
    </div>
  );
}

export function PricingPageView({
  plans,
  durations,
  features,
  entitlements,
  coupons,
  settings,
  currentSubscription,
  currentPlanId = 'free',
  onSelectPlan,
  previewMode = false,
  forcedDurationId,
}: PricingPageViewProps) {
  const activeDurations = useMemo(
    () => durations.filter((d) => d.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    [durations]
  );

  const [selectedDurationId, setSelectedDurationId] = useState<string>(
    forcedDurationId || activeDurations[0]?.id || 'dur_1m'
  );

  useEffect(() => {
    if (forcedDurationId) {
      setSelectedDurationId(forcedDurationId);
    } else if (!activeDurations.some((d) => d.id === selectedDurationId) && activeDurations[0]) {
      setSelectedDurationId(activeDurations[0].id);
    }
  }, [activeDurations, forcedDurationId, selectedDurationId]);

  const selectedDuration =
    activeDurations.find((d) => d.id === selectedDurationId) || activeDurations[0];

  const visiblePlans = useMemo(
    () =>
      plans
        .filter((p) => p.isActive && !p.isArchived && p.isVisible && !p.isFreeTier)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [plans]
  );

  const comparisonPlans = useMemo(
    () =>
      plans
        .filter((p) => p.isActive && !p.isArchived && (p.isVisible || p.isFreeTier))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [plans]
  );

  const activeOffers = useMemo(
    () => (settings.offers || []).filter((o) => isOfferActive(o)),
    [settings.offers]
  );

  const comparisonRows = useMemo(
    () => buildComparisonMatrix(features, comparisonPlans, entitlements),
    [comparisonPlans, entitlements, features]
  );

  const headingParts = useMemo(() => {
    const h = settings.hero.heading || 'Choose Your Typing Journey';
    const word = settings.hero.highlightWord;
    if (!word || !h.includes(word)) return { before: h, highlight: '', after: '' };
    const idx = h.indexOf(word);
    return {
      before: h.slice(0, idx),
      highlight: word,
      after: h.slice(idx + word.length),
    };
  }, [settings.hero.heading, settings.hero.highlightWord]);

  const scrollToPlans = () => {
    const el = document.getElementById('plans-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* ── HERO SECTION ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-gradient-to-br from-[#120d2f] via-[#1c1347] to-[#0f172a] px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-56 w-56 rounded-full bg-violet-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-6">
          {/* Left subtle keyboard illustration */}
          <div className="hidden w-36 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm lg:flex">
            <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden="true">
              <rect x="4" y="8" width="112" height="54" rx="8" fill="#1e1b4b" stroke="#8b5cf6" strokeWidth="2" />
              {[0, 1, 2].map((row) =>
                [0, 1, 2, 3, 4, 5, 6].map((col) => (
                  <rect
                    key={`${row}-${col}`}
                    x={12 + col * 14}
                    y={16 + row * 12}
                    width="11"
                    height="9"
                    rx="2"
                    fill={row === 1 && col === 3 ? '#a855f7' : '#312e81'}
                  />
                ))
              )}
              <rect x="34" y="51" width="52" height="6" rx="2" fill="#4f46e5" />
            </svg>
            <span className="mt-2 text-[11px] font-medium text-violet-200">Pro Key Layouts</span>
          </div>

          {/* Center copy */}
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-2">
              {settings.hero.badge && (
                <Badge className="border-amber-400/30 bg-amber-400/15 text-amber-300 hover:bg-amber-400/20">
                  <Crown className="mr-1 h-3 w-3" /> {settings.hero.badge}
                </Badge>
              )}
              {settings.hero.offerBadge && (
                <Badge className="border-violet-400/30 bg-violet-500/20 text-violet-200">
                  <Sparkles className="mr-1 h-3 w-3" /> {settings.hero.offerBadge}
                </Badge>
              )}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              {headingParts.before}
              {headingParts.highlight && (
                <span className="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
                  {headingParts.highlight}
                </span>
              )}
              {headingParts.after}
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100/85 sm:text-base">
              {settings.hero.description}
            </p>

            {/* Feature Pills */}
            {settings.hero.pills?.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {settings.hero.pills.map((pill, i) => (
                  <span
                    key={`${pill}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm"
                  >
                    {i === 0 && <Zap className="h-3 w-3 text-amber-300" />}
                    {i === 1 && <Gamepad2 className="h-3 w-3 text-violet-300" />}
                    {i === 2 && <Trophy className="h-3 w-3 text-emerald-300" />}
                    {i >= 3 && <Award className="h-3 w-3 text-sky-300" />}
                    {pill}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right subtle speed meter illustration */}
          <div className="hidden w-36 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm lg:flex">
            <svg viewBox="0 0 120 75" className="h-16 w-28" aria-hidden="true">
              <path
                d="M 16 62 A 44 44 0 0 1 104 62"
                fill="none"
                stroke="#312e81"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M 16 62 A 44 44 0 0 1 88 26"
                fill="none"
                stroke="#a855f7"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <line x1="60" y1="62" x2="86" y2="31" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="60" cy="62" r="5" fill="#fbbf24" />
            </svg>
            <span className="mt-1 text-[11px] font-semibold text-amber-300">Type Faster</span>
          </div>
        </div>
      </section>

      {/* ── DYNAMIC PROMOTIONAL OFFER BANNER ────────────────────────── */}
      {activeOffers.length > 0 && (
        <div className="space-y-2">
          {activeOffers.map((offer) => (
            <OfferBanner
              key={offer.id}
              title={offer.title}
              description={offer.description}
              couponCode={offer.couponCode}
              expiresAt={offer.expiresAt}
              bannerColor={offer.bannerColor}
            />
          ))}
        </div>
      )}

      {/* ── DURATION SELECTOR ───────────────────────────────────────── */}
      {activeDurations.length > 0 && (
        <div id="plans-section" className="flex flex-col items-center gap-2 pt-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
            {activeDurations.map((d) => {
              const active = d.id === selectedDuration?.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDurationId(d.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all sm:text-sm',
                    active
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>{d.label}</span>
                  {d.discountPercent > 0 && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                        active ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      )}
                    >
                      -{d.discountPercent}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {selectedDuration && selectedDuration.months > 1 && (
            <p className="text-xs text-muted-foreground">
              Showing effective monthly pricing billed for{' '}
              <span className="font-semibold text-foreground">{selectedDuration.months} months</span> (
              {selectedDuration.months * 30} days validity)
            </p>
          )}
        </div>
      )}

      {/* ── DYNAMIC PRICING CARDS ───────────────────────────────────── */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-3">
        {visiblePlans.map((plan) => {
          const calc = selectedDuration
            ? calculateSubscriptionPrice({ plan, duration: selectedDuration, coupons, includeGst: true })
            : null;
          const isCurrent = currentPlanId === plan.id;
          const planEnts = entitlements
            .filter((e) => e.planId === plan.id && e.showOnCard)
            .sort((a, b) => a.displayOrder - b.displayOrder);
          const originalMonthly = Math.max(plan.originalPriceMonthly, plan.sellingPriceMonthly);
          const discountPct =
            originalMonthly > 0
              ? Math.round(((originalMonthly - (calc?.effectiveMonthlyPrice ?? plan.sellingPriceMonthly)) / originalMonthly) * 100)
              : 0;
          const isPopular = plan.isRecommended;

          return (
            <Card
              key={plan.id}
              className={cn(
                'relative flex flex-col overflow-hidden rounded-2xl border-2 transition-all duration-200 hover:-translate-y-1',
                isPopular
                  ? 'border-violet-500 bg-gradient-to-b from-violet-600 via-purple-700 to-indigo-800 text-white shadow-2xl shadow-violet-500/25'
                  : 'border-border bg-card text-foreground shadow-sm hover:shadow-lg'
              )}
            >
              {isPopular && (
                <div className="absolute right-4 top-3">
                  <Badge className="border-0 bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                    ★ {plan.badgeText || 'MOST POPULAR'}
                  </Badge>
                </div>
              )}
              {!isPopular && plan.badgeText && (
                <div className="absolute right-4 top-3">
                  <Badge variant="secondary" className="text-[10px] font-semibold">
                    {plan.badgeText}
                  </Badge>
                </div>
              )}

              <CardContent className="flex flex-1 flex-col p-6">
                {/* Header */}
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-md',
                      isPopular
                        ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950'
                        : `bg-gradient-to-br ${plan.gradientClass}`
                    )}
                  >
                    {renderPlanIcon(plan.icon, 'h-6 w-6')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    <p
                      className={cn(
                        'text-xs',
                        isPopular ? 'text-violet-100/85' : 'text-muted-foreground'
                      )}
                    >
                      {plan.tagline}
                    </p>
                  </div>
                </div>

                {/* Price */}
                <div className="mt-5">
                  <div className="flex items-center gap-2">
                    {originalMonthly > (calc?.effectiveMonthlyPrice ?? plan.sellingPriceMonthly) && (
                      <span
                        className={cn(
                          'text-sm line-through',
                          isPopular ? 'text-violet-200/75' : 'text-muted-foreground'
                        )}
                      >
                        ₹{originalMonthly}/mo
                      </span>
                    )}
                    {discountPct > 0 && (
                      <Badge
                        className={cn(
                          'border-0 text-[10px] font-bold',
                          isPopular
                            ? 'bg-white/20 text-white'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        )}
                      >
                        {discountPct}% OFF
                      </Badge>
                    )}
                  </div>

                  <div className="mt-0.5 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-tight">
                      ₹{calc?.effectiveMonthlyPrice ?? plan.sellingPriceMonthly}
                    </span>
                    <span
                      className={cn(
                        'text-sm font-medium',
                        isPopular ? 'text-violet-100/85' : 'text-muted-foreground'
                      )}
                    >
                      /month
                    </span>
                  </div>

                  {calc && selectedDuration && (
                    <p
                      className={cn(
                        'mt-1 text-xs',
                        isPopular ? 'text-violet-100/85' : 'text-muted-foreground'
                      )}
                    >
                      Pay ₹{calc.totalPayable} total (incl. GST) · Save ₹{calc.totalSavings}
                    </p>
                  )}
                </div>

                {/* CTA */}
                <Button
                  size="lg"
                  disabled={previewMode}
                  onClick={() =>
                    selectedDuration && onSelectPlan(plan.id, selectedDuration.id, selectedDuration.months)
                  }
                  className={cn(
                    'mt-5 w-full font-semibold',
                    isPopular
                      ? 'bg-white text-violet-700 hover:bg-violet-50'
                      : 'border-2 bg-transparent hover:bg-muted'
                  )}
                  style={
                    !isPopular
                      ? { borderColor: plan.accentColor, color: plan.accentColor }
                      : undefined
                  }
                >
                  {isCurrent ? (
                    <>Renew {plan.name}</>
                  ) : (
                    <>
                      Get {plan.name} <ArrowRight className="ml-1.5 h-4 w-4" />
                    </>
                  )}
                </Button>

                {isCurrent && currentSubscription?.expiresAt && (
                  <p
                    className={cn(
                      'mt-2 text-center text-[11px]',
                      isPopular ? 'text-violet-100' : 'text-muted-foreground'
                    )}
                  >
                    Current plan · Expires {new Date(currentSubscription.expiresAt).toLocaleDateString()}
                  </p>
                )}

                {/* Feature list derived from entitlement registry */}
                <ul
                  className={cn(
                    'mt-5 flex-1 space-y-2.5 border-t pt-4 text-sm',
                    isPopular ? 'border-white/15' : 'border-border'
                  )}
                >
                  {planEnts.map((ent) => {
                    const feature = features.find((f) => f.featureKey === ent.featureKey);
                    const formatted = formatEntitlementDisplay(ent, feature);
                    const included = ent.accessType !== 'disabled';
                    const label =
                      ent.cardLabel ||
                      `${feature?.name || ent.featureKey}${
                        !formatted.isBoolean && formatted.label ? ` (${formatted.label})` : ''
                      }`;

                    return (
                      <li key={ent.featureKey} className="flex items-start gap-2">
                        {included ? (
                          <Check
                            className={cn(
                              'mt-0.5 h-4 w-4 shrink-0',
                              isPopular ? 'text-amber-300' : 'text-emerald-500'
                            )}
                          />
                        ) : (
                          <X
                            className={cn(
                              'mt-0.5 h-4 w-4 shrink-0',
                              isPopular ? 'text-white/40' : 'text-muted-foreground/40'
                            )}
                          />
                        )}
                        <span
                          className={cn(
                            included
                              ? isPopular
                                ? 'text-white'
                                : 'text-foreground'
                              : isPopular
                              ? 'text-white/50 line-through'
                              : 'text-muted-foreground/60 line-through'
                          )}
                        >
                          {label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* ── COMPARISON TABLE + WHY UPGRADE ──────────────────────────── */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Comparison Table */}
        <Card className="overflow-hidden border-border lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-5 py-3.5">
            <BarChart3 className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Plan Features Comparison
            </h2>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/20">
                  <TableHead className="min-w-[160px] font-semibold text-foreground">Feature</TableHead>
                  {comparisonPlans.map((p) => (
                    <TableHead
                      key={p.id}
                      className={cn(
                        'text-center font-semibold',
                        p.isRecommended ? 'text-violet-600 dark:text-violet-400' : 'text-foreground'
                      )}
                    >
                      {p.name}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {comparisonRows.map((row) => (
                  <TableRow key={row.feature.featureKey}>
                    <TableCell className="text-xs font-medium text-foreground sm:text-sm">
                      {row.feature.name}
                    </TableCell>
                    {comparisonPlans.map((p) => {
                      const val = row.values[p.id];
                      return (
                        <TableCell key={p.id} className="text-center text-xs">
                          {val.isBoolean ? (
                            val.value ? (
                              <Check className="mx-auto h-4 w-4 text-emerald-500" />
                            ) : (
                              <X className="mx-auto h-4 w-4 text-muted-foreground/40" />
                            )
                          ) : (
                            <span
                              className={cn(
                                'font-medium',
                                p.isRecommended
                                  ? 'text-violet-600 dark:text-violet-400'
                                  : 'text-foreground'
                              )}
                            >
                              {val.label}
                            </span>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* Why Upgrade */}
        <Card className="border-border lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-5 py-3.5">
            <Rocket className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Why Upgrade to Pro or Elite?
            </h2>
          </div>
          <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {settings.whyUpgrade.map((item, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/20 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
                  {renderSectionIcon(item.icon, 'h-4 w-4')}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* ── FAQ + TRUST SECTION ─────────────────────────────────────── */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
              ?
            </span>
            Frequently Asked Questions
          </h2>
          <Card className="border-border px-4">
            <Accordion type="single" collapsible className="w-full">
              {settings.faqs.map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left text-sm font-semibold hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </div>

        <div className="flex flex-col justify-center gap-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {settings.trustItems.map((t, i) => (
              <Card key={i} className="border-border">
                <CardContent className="flex flex-col items-center p-4 text-center">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    {renderSectionIcon(t.icon, 'h-5 w-5')}
                  </div>
                  <p className="text-sm font-bold text-foreground">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{t.subtitle}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Read our{' '}
            <a href="/privacy-policy" className="underline hover:text-foreground">
              Privacy Policy
            </a>
            ,{' '}
            <a href="/terms-and-conditions" className="underline hover:text-foreground">
              Terms & Conditions
            </a>{' '}
            before purchasing.
          </p>
        </div>
      </section>

      {/* ── FINAL CTA ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl overflow-hidden rounded-2xl bg-gradient-to-r from-[#120d2f] via-[#2b1875] to-[#120d2f] p-6 text-white shadow-xl sm:px-10 sm:py-8">
        <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-4">
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 sm:flex">
              <Trophy className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold sm:text-2xl">{settings.finalCta.heading}</h2>
              <p className="mt-1 text-sm text-indigo-100/85">{settings.finalCta.description}</p>
            </div>
          </div>
          <Button
            size="lg"
            onClick={scrollToPlans}
            className="shrink-0 rounded-full bg-amber-400 px-7 font-bold text-slate-950 shadow-lg hover:bg-amber-300"
          >
            {settings.finalCta.buttonText} <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  );
}
