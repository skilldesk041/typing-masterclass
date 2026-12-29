import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAdmin } from '@/contexts/AdminContext';
import { PricingPageView } from '@/components/subscription/PricingPageView';
import {
  deleteUserOverride,
  getAllOverrides,
  getAllPaymentOrders,
  getAllUserSubscriptions,
  getAuditLogs,
  getDraftPageSettings,
  getLocalCoupons,
  getLocalDurations,
  getLocalEntitlements,
  getLocalFeatures,
  getLocalPlans,
  getSubscriptionLifecycleState,
  publishPageSettings,
  saveDraftPageSettings,
  saveLocalCoupons,
  saveLocalDurations,
  saveLocalEntitlements,
  saveLocalFeatures,
  saveLocalPlans,
  saveUserOverride,
  upsertUserSubscription,
  type AccessType,
  type BillingDuration,
  type Coupon,
  type FeatureDefinition,
  type PlanEntitlement,
  type PricingPageSettings,
  type SubscriptionPlan,
  type UserSubscription,
} from '@/lib/subscription';
import { getProfiles } from '@/contexts/StudentContext';
import {
  AlertCircle,
  Copy,
  CreditCard,
  DollarSign,
  Eye,
  History,
  Layers,
  Megaphone,
  Monitor,
  Plus,
  Save,
  ShieldCheck,
  Sliders,
  Smartphone,
  Tablet,
  Tag,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ACCESS_TYPE_OPTIONS: { value: AccessType; label: string }[] = [
  { value: 'disabled', label: 'Disabled' },
  { value: 'enabled', label: 'Enabled' },
  { value: 'unlimited', label: 'Unlimited' },
  { value: 'daily_limit', label: 'Daily Limit' },
  { value: 'weekly_limit', label: 'Weekly Limit' },
  { value: 'monthly_limit', label: 'Monthly Limit' },
  { value: 'per_subscription_limit', label: 'Per Subscription' },
  { value: 'duration_limit', label: 'Minutes / Day' },
];

export const PlansManager = () => {
  const { toast } = useToast();
  const { user } = useAdmin();
  const { catalogSource, refreshCatalog } = useSubscription();
  const actorId = user?.email || user?.uid || 'admin';

  const [plans, setPlans] = useState<SubscriptionPlan[]>(() => getLocalPlans());
  const [durations, setDurations] = useState<BillingDuration[]>(() => getLocalDurations());
  const [features, setFeatures] = useState<FeatureDefinition[]>(() => getLocalFeatures());
  const [entitlements, setEntitlements] = useState<PlanEntitlement[]>(() => getLocalEntitlements());
  const [coupons, setCoupons] = useState<Coupon[]>(() => getLocalCoupons());
  const [draftSettings, setDraftSettings] = useState<PricingPageSettings>(() => getDraftPageSettings());
  const [selectedPlanForMatrix, setSelectedPlanForMatrix] = useState<string>('basic');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewDark, setPreviewDark] = useState(false);

  // User subscription management state
  const [subs, setSubs] = useState<UserSubscription[]>(() => getAllUserSubscriptions());
  const [overrides, setOverrides] = useState(() => getAllOverrides());
  const [assignEmail, setAssignEmail] = useState('');
  const [assignPlanId, setAssignPlanId] = useState('pro');
  const [assignDays, setAssignDays] = useState(30);
  const [overrideUserId, setOverrideUserId] = useState('');
  const [overrideFeatureKey, setOverrideFeatureKey] = useState('exam.advanced');
  const [overrideAccessType, setOverrideAccessType] = useState<AccessType>('unlimited');
  const [overrideLimit, setOverrideLimit] = useState('');

  const [auditLogs, setAuditLogs] = useState(() => getAuditLogs());
  const orders = useMemo(() => getAllPaymentOrders(), []);
  const studentProfiles = useMemo(() => Object.values(getProfiles()), []);

  const refreshAdminState = async () => {
    setSubs(getAllUserSubscriptions());
    setOverrides(getAllOverrides());
    setAuditLogs(getAuditLogs());
    await refreshCatalog();
  };

  // ── Real Metrics (zero fake analytics) ─────────────────────────────────────
  const stats = useMemo(() => {
    const activeSubs = subs.filter((s) => getSubscriptionLifecycleState(s).isActivePaid);
    const expiredSubs = subs.filter((s) => getSubscriptionLifecycleState(s).status === 'expired');
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const failedOrders = orders.filter((o) => o.status === 'failed');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const mrr = activeSubs.reduce((sum, s) => {
      const p = plans.find((pl) => pl.id === s.planId);
      return sum + (p?.sellingPriceMonthly || 0);
    }, 0);
    const freeUsers = Math.max(0, studentProfiles.length - activeSubs.length);

    return {
      activeCount: activeSubs.length,
      expiredCount: expiredSubs.length,
      freeUsers,
      totalRevenue,
      mrr,
      failedCount: failedOrders.length,
      paidOrdersCount: paidOrders.length,
    };
  }, [orders, plans, studentProfiles.length, subs]);

  // ── Plans CRUD ─────────────────────────────────────────────────────────────
  const addPlan = () => {
    const slug = `plan_${Date.now().toString().slice(-4)}`;
    setPlans((prev) => [
      ...prev,
      {
        id: slug,
        slug,
        name: 'New Plan',
        tagline: 'Describe this plan',
        description: '',
        icon: 'sparkles',
        accentColor: '#6366f1',
        gradientClass: 'from-indigo-500 to-purple-500',
        originalPriceMonthly: 149,
        sellingPriceMonthly: 99,
        currency: 'INR',
        displayOrder: prev.length + 1,
        isRecommended: false,
        isVisible: true,
        isActive: true,
        isArchived: false,
        isFreeTier: false,
        currentVersion: 1,
      },
    ]);
  };

  const duplicatePlan = (plan: SubscriptionPlan) => {
    const id = `${plan.id}_copy_${Date.now().toString().slice(-3)}`;
    setPlans((prev) => [
      ...prev,
      { ...plan, id, slug: id, name: `${plan.name} (Copy)`, isRecommended: false, displayOrder: prev.length + 1 },
    ]);
  };

  const updatePlan = (idx: number, patch: Partial<SubscriptionPlan>) => {
    setPlans((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const deletePlanSafe = (plan: SubscriptionPlan) => {
    if (plan.isFreeTier) {
      toast({ title: 'Cannot delete free tier', variant: 'destructive' });
      return;
    }
    const inUse = subs.some((s) => s.planId === plan.id);
    if (inUse) {
      toast({
        title: 'Plan has existing subscriptions',
        description: 'Archive or disable this plan instead of deleting it.',
        variant: 'destructive',
      });
      return;
    }
    setPlans((prev) => prev.filter((p) => p.id !== plan.id));
  };

  const handleSavePlans = async () => {
    saveLocalPlans(plans, actorId);
    saveLocalDurations(durations, actorId);
    await refreshAdminState();
    toast({ title: 'Plans & billing durations saved' });
  };

  // ── Feature Entitlements CRUD ──────────────────────────────────────────────
  const updateEntitlement = (planId: string, featureKey: string, patch: Partial<PlanEntitlement>) => {
    setEntitlements((prev) => {
      const idx = prev.findIndex((e) => e.planId === planId && e.featureKey === featureKey);
      if (idx >= 0) {
        return prev.map((e, i) => (i === idx ? { ...e, ...patch } : e));
      }
      return [
        ...prev,
        {
          planId,
          featureKey,
          accessType: 'disabled',
          showOnCard: false,
          displayOrder: prev.length + 1,
          ...patch,
        },
      ];
    });
  };

  const addFeature = () => {
    const key = `custom.feature_${Date.now().toString().slice(-4)}`;
    setFeatures((prev) => [
      ...prev,
      {
        featureKey: key,
        name: 'New Feature',
        description: '',
        category: 'General',
        comparisonVisible: true,
        displayOrder: prev.length + 1,
        isActive: true,
      },
    ]);
  };

  const handleSaveFeatures = async () => {
    saveLocalFeatures(features, actorId);
    saveLocalEntitlements(entitlements, actorId);
    await refreshAdminState();
    toast({ title: 'Feature registry & limits saved' });
  };

  // ── Coupons & Offers CRUD ──────────────────────────────────────────────────
  const addCoupon = () => {
    setCoupons((prev) => [
      ...prev,
      {
        id: `cp_${Date.now()}`,
        code: `PROMO${Math.floor(10 + Math.random() * 89)}`,
        description: '',
        discountType: 'percentage',
        discountValue: 15,
        maxDiscount: 200,
        minPurchaseAmount: 0,
        applicablePlanIds: ['basic', 'pro', 'elite'],
        applicableDurationIds: durations.map((d) => d.id),
        maxTotalRedemptions: null,
        maxPerUserRedemptions: 1,
        currentRedemptions: 0,
        firstPurchaseOnly: false,
        isActive: true,
      },
    ]);
  };

  const handleSaveCoupons = async () => {
    saveLocalCoupons(coupons, actorId);
    await refreshAdminState();
    toast({ title: 'Coupons saved' });
  };

  // ── User Subscriptions ─────────────────────────────────────────────────────
  const handleAssignSubscription = async () => {
    const email = assignEmail.trim().toLowerCase();
    const matchedProfile = studentProfiles.find((p) => p.email.toLowerCase() === email);
    const uid = matchedProfile?.uid || email;
    if (!uid) {
      toast({ title: 'Enter a student email or UID', variant: 'destructive' });
      return;
    }
    const plan = plans.find((p) => p.id === assignPlanId);
    if (!plan) return;

    const now = new Date();
    const expires = new Date(now.getTime() + assignDays * 86400000);
    upsertUserSubscription(
      {
        id: `sub_${Date.now()}`,
        userId: uid,
        userEmail: matchedProfile?.email || email,
        userName: matchedProfile?.displayName || email,
        planId: plan.id,
        planVersion: plan.currentVersion,
        durationMonths: Math.max(1, Math.round(assignDays / 30)),
        status: 'active',
        startAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        autoRenew: false,
        amountPaid: 0,
        currency: 'INR',
        grantedBy: actorId,
        isComplimentary: true,
        notes: 'Assigned via Admin Dashboard',
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
      actorId,
      `Complimentary ${plan.name} access for ${assignDays} days`
    );
    setAssignEmail('');
    await refreshAdminState();
    toast({ title: `Assigned ${plan.name} for ${assignDays} days` });
  };

  const handleExtendSub = async (sub: UserSubscription, days: number) => {
    const base = sub.expiresAt && new Date(sub.expiresAt).getTime() > Date.now()
      ? new Date(sub.expiresAt).getTime()
      : Date.now();
    upsertUserSubscription(
      { ...sub, status: 'active', expiresAt: new Date(base + days * 86400000).toISOString() },
      actorId,
      `Extended by ${days} days`
    );
    await refreshAdminState();
    toast({ title: `Extended subscription by ${days} days` });
  };

  const handleRevokeSub = async (sub: UserSubscription) => {
    upsertUserSubscription(
      { ...sub, status: 'revoked' },
      actorId,
      'Revoked by administrator'
    );
    await refreshAdminState();
    toast({ title: 'Subscription revoked' });
  };

  const handleAddOverride = async () => {
    if (!overrideUserId.trim()) return;
    saveUserOverride(
      {
        id: `ovr_${Date.now()}`,
        userId: overrideUserId.trim(),
        featureKey: overrideFeatureKey,
        accessType: overrideAccessType,
        limitValue: overrideLimit ? Number(overrideLimit) : null,
        reason: 'Admin override',
        createdBy: actorId,
        createdAt: new Date().toISOString(),
      },
      actorId
    );
    setOverrideUserId('');
    setOverrideLimit('');
    await refreshAdminState();
    toast({ title: 'User entitlement override saved' });
  };

  // ── Draft / Preview / Publish ──────────────────────────────────────────────
  const handleSaveDraft = () => {
    saveDraftPageSettings(draftSettings);
    toast({ title: 'Draft saved', description: 'Changes are not yet live on /pricing.' });
  };

  const handlePublish = async () => {
    publishPageSettings(draftSettings, actorId);
    await refreshAdminState();
    toast({ title: 'Pricing page published!', description: 'Live /pricing page updated.' });
  };

  return (
    <div className="space-y-4">
      {/* Backend sync status banner */}
      {catalogSource === 'local_fallback' && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">Local catalog mode:</span> Run the Supabase migration{' '}
            <code className="rounded bg-black/10 px-1 py-0.5">
              supabase/migrations/20261229000000_subscription_system.sql
            </code>{' '}
            and deploy the Edge Functions to persist catalog data and enable live Razorpay server verification.
          </div>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap gap-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="plans">Plans & Durations</TabsTrigger>
          <TabsTrigger value="features">Features & Limits</TabsTrigger>
          <TabsTrigger value="coupons">Coupons & Offers</TabsTrigger>
          <TabsTrigger value="users">User Subscriptions</TabsTrigger>
          <TabsTrigger value="preview">Preview & Publish</TabsTrigger>
          <TabsTrigger value="gateway">Gateway & Audit</TabsTrigger>
        </TabsList>

        {/* ── OVERVIEW ─────────────────────────────────────────────── */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card><CardContent className="p-4">
              <DollarSign className="mb-1 h-4 w-4 text-emerald-500" />
              <p className="text-2xl font-bold text-foreground">₹{stats.totalRevenue}</p>
              <p className="text-xs text-muted-foreground">Total Verified Revenue</p>
            </CardContent></Card>
            <Card><CardContent className="p-4">
              <TrendingUp className="mb-1 h-4 w-4 text-violet-500" />
              <p className="text-2xl font-bold text-foreground">₹{stats.mrr}</p>
              <p className="text-xs text-muted-foreground">Active MRR</p>
            </CardContent></Card>
            <Card><CardContent className="p-4">
              <Users className="mb-1 h-4 w-4 text-blue-500" />
              <p className="text-2xl font-bold text-foreground">{stats.activeCount}</p>
              <p className="text-xs text-muted-foreground">Active Subscribers ({stats.freeUsers} free)</p>
            </CardContent></Card>
            <Card><CardContent className="p-4">
              <AlertCircle className="mb-1 h-4 w-4 text-amber-500" />
              <p className="text-2xl font-bold text-foreground">{stats.expiredCount} / {stats.failedCount}</p>
              <p className="text-xs text-muted-foreground">Expired Subs / Failed Payments</p>
            </CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Plan Distribution</CardTitle>
              <CardDescription>Computed directly from actual stored subscription records.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {plans.filter((p) => !p.isFreeTier).map((p) => {
                const count = subs.filter((s) => s.planId === p.id && getSubscriptionLifecycleState(s).isActivePaid).length;
                return (
                  <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">₹{p.sellingPriceMonthly}/mo</p>
                    </div>
                    <Badge variant="secondary">{count} active</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── PLANS & DURATIONS ────────────────────────────────────── */}
        <TabsContent value="plans" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="h-4 w-4" /> Plans Manager
                </CardTitle>
                <CardDescription>Create, edit, duplicate, archive, and configure pricing plans.</CardDescription>
              </div>
              <Button size="sm" onClick={addPlan}><Plus className="mr-1 h-3.5 w-3.5" /> Add Plan</Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {plans.map((p, idx) => (
                <div key={p.id} className="space-y-3 rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">{p.name}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">{p.id}</Badge>
                      {p.isRecommended && <Badge className="bg-violet-600 text-white">MOST POPULAR</Badge>}
                      {p.isArchived && <Badge variant="secondary">ARCHIVED</Badge>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => duplicatePlan(p)} title="Duplicate">
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deletePlanSafe(p)} title="Delete">
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div><Label className="text-xs">Name</Label><Input value={p.name} onChange={(e) => updatePlan(idx, { name: e.target.value })} /></div>
                    <div><Label className="text-xs">Original ₹/mo</Label><Input type="number" value={p.originalPriceMonthly} onChange={(e) => updatePlan(idx, { originalPriceMonthly: Number(e.target.value) })} /></div>
                    <div><Label className="text-xs">Selling ₹/mo</Label><Input type="number" value={p.sellingPriceMonthly} onChange={(e) => updatePlan(idx, { sellingPriceMonthly: Number(e.target.value) })} /></div>
                    <div><Label className="text-xs">Display Order</Label><Input type="number" value={p.displayOrder} onChange={(e) => updatePlan(idx, { displayOrder: Number(e.target.value) })} /></div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><Label className="text-xs">Tagline</Label><Input value={p.tagline} onChange={(e) => updatePlan(idx, { tagline: e.target.value })} /></div>
                    <div><Label className="text-xs">Badge Text</Label><Input value={p.badgeText || ''} onChange={(e) => updatePlan(idx, { badgeText: e.target.value })} placeholder="MOST POPULAR" /></div>
                    <div><Label className="text-xs">Accent Color</Label><Input type="color" value={p.accentColor} onChange={(e) => updatePlan(idx, { accentColor: e.target.value })} /></div>
                  </div>

                  <div className="flex flex-wrap gap-5 pt-1 text-xs">
                    <label className="flex items-center gap-2"><Switch checked={p.isActive} onCheckedChange={(v) => updatePlan(idx, { isActive: v })} /> Active</label>
                    <label className="flex items-center gap-2"><Switch checked={p.isVisible} onCheckedChange={(v) => updatePlan(idx, { isVisible: v })} /> Visible on Pricing</label>
                    <label className="flex items-center gap-2"><Switch checked={p.isRecommended} onCheckedChange={(v) => updatePlan(idx, { isRecommended: v })} /> Recommended</label>
                    <label className="flex items-center gap-2"><Switch checked={p.isArchived} onCheckedChange={(v) => updatePlan(idx, { isArchived: v })} /> Archived</label>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Billing Durations</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setDurations((d) => [...d, { id: `dur_${Date.now()}`, label: 'Custom', months: 2, discountPercent: 5, displayOrder: d.length + 1, isActive: true }])}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add Duration
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {durations.map((d, idx) => (
                <div key={d.id} className="grid items-center gap-2 rounded-lg border border-border p-3 sm:grid-cols-6">
                  <Input value={d.label} onChange={(e) => setDurations((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))} placeholder="Label" />
                  <Input type="number" value={d.months} onChange={(e) => setDurations((prev) => prev.map((x, i) => (i === idx ? { ...x, months: Number(e.target.value) } : x)))} placeholder="Months" />
                  <Input type="number" value={d.discountPercent} onChange={(e) => setDurations((prev) => prev.map((x, i) => (i === idx ? { ...x, discountPercent: Number(e.target.value) } : x)))} placeholder="Discount %" />
                  <Input type="number" value={d.displayOrder} onChange={(e) => setDurations((prev) => prev.map((x, i) => (i === idx ? { ...x, displayOrder: Number(e.target.value) } : x)))} placeholder="Order" />
                  <label className="flex items-center gap-2 text-xs"><Switch checked={d.isActive} onCheckedChange={(v) => setDurations((prev) => prev.map((x, i) => (i === idx ? { ...x, isActive: v } : x)))} /> Active</label>
                  <Button size="icon" variant="ghost" onClick={() => setDurations((prev) => prev.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              ))}
              <Button onClick={handleSavePlans}><Save className="mr-1.5 h-4 w-4" /> Save Plans & Durations</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── FEATURES & LIMITS ────────────────────────────────────── */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sliders className="h-4 w-4" /> Feature Registry & Limits Manager
                </CardTitle>
                <CardDescription>
                  Single source of truth for pricing cards, comparison table, and access control.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select value={selectedPlanForMatrix} onValueChange={setSelectedPlanForMatrix}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={addFeature}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add Feature
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {features.map((f, idx) => {
                const ent = entitlements.find((e) => e.planId === selectedPlanForMatrix && e.featureKey === f.featureKey);
                const accessType = ent?.accessType || 'disabled';
                const needsLimit = accessType.includes('limit');

                return (
                  <div key={f.featureKey} className="grid items-center gap-2 rounded-lg border border-border p-3 lg:grid-cols-12">
                    <div className="lg:col-span-3">
                      <Input
                        value={f.name}
                        onChange={(e) => setFeatures((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                        className="h-8 text-xs font-medium"
                      />
                      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{f.featureKey}</p>
                    </div>
                    <div className="lg:col-span-3">
                      <Select
                        value={accessType}
                        onValueChange={(v) => updateEntitlement(selectedPlanForMatrix, f.featureKey, { accessType: v as AccessType })}
                      >
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ACCESS_TYPE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        type="number"
                        disabled={!needsLimit}
                        placeholder="Limit"
                        value={ent?.limitValue ?? ''}
                        onChange={(e) =>
                          updateEntitlement(selectedPlanForMatrix, f.featureKey, {
                            limitValue: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        placeholder="Card label override"
                        value={ent?.cardLabel || ''}
                        onChange={(e) =>
                          updateEntitlement(selectedPlanForMatrix, f.featureKey, { cardLabel: e.target.value })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 lg:col-span-2">
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <Switch
                          checked={ent?.showOnCard ?? false}
                          onCheckedChange={(v) => updateEntitlement(selectedPlanForMatrix, f.featureKey, { showOnCard: v })}
                        />
                        Card
                      </label>
                    </div>
                  </div>
                );
              })}
              <Button onClick={handleSaveFeatures}><Save className="mr-1.5 h-4 w-4" /> Save Features & Limits</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── COUPONS & OFFERS ─────────────────────────────────────── */}
        <TabsContent value="coupons" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base"><Tag className="h-4 w-4" /> Coupons</CardTitle>
                <CardDescription>Configure percentage or fixed discounts, caps, dates, and limits.</CardDescription>
              </div>
              <Button size="sm" onClick={addCoupon}><Plus className="mr-1 h-3.5 w-3.5" /> Add Coupon</Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {coupons.map((c, idx) => (
                <div key={c.id} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input value={c.code} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, code: e.target.value.toUpperCase() } : x)))} placeholder="CODE" />
                    <Select value={c.discountType} onValueChange={(v) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, discountType: v as 'percentage' | 'fixed' } : x)))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage</SelectItem>
                        <SelectItem value="fixed">Fixed ₹</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="number" value={c.discountValue} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, discountValue: Number(e.target.value) } : x)))} placeholder="Value" />
                    <Input type="number" value={c.maxDiscount ?? ''} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, maxDiscount: e.target.value ? Number(e.target.value) : null } : x)))} placeholder="Max ₹" />
                    <Input type="number" value={c.minPurchaseAmount} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, minPurchaseAmount: Number(e.target.value) } : x)))} placeholder="Min ₹" />
                    <div className="flex items-center justify-end gap-2">
                      <Switch checked={c.isActive} onCheckedChange={(v) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, isActive: v } : x)))} />
                      <Button size="icon" variant="ghost" onClick={() => setCoupons((prev) => prev.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3 text-xs">
                    <div><Label className="text-[11px]">Expires At (optional)</Label><Input type="date" value={c.expiresAt ? c.expiresAt.slice(0, 10) : ''} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, expiresAt: e.target.value ? new Date(e.target.value + 'T23:59:59Z').toISOString() : null } : x)))} /></div>
                    <div><Label className="text-[11px]">Total Usage Limit</Label><Input type="number" value={c.maxTotalRedemptions ?? ''} onChange={(e) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, maxTotalRedemptions: e.target.value ? Number(e.target.value) : null } : x)))} /></div>
                    <label className="mt-5 flex items-center gap-2"><Switch checked={c.firstPurchaseOnly} onCheckedChange={(v) => setCoupons((prev) => prev.map((x, i) => (i === idx ? { ...x, firstPurchaseOnly: v } : x)))} /> First purchase only</label>
                  </div>
                </div>
              ))}
              <Button onClick={handleSaveCoupons}><Save className="mr-1.5 h-4 w-4" /> Save Coupons</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base"><Megaphone className="h-4 w-4" /> Promotional Banners</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setDraftSettings((s) => ({ ...s, offers: [...s.offers, { id: `offer_${Date.now()}`, title: 'New Offer', description: '', badge: 'OFFER', active: true, bannerColor: 'from-violet-600 via-purple-600 to-indigo-600', applicablePlanIds: [], applicableDurationIds: [] }] }))}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add Banner
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {draftSettings.offers.map((o, idx) => (
                <div key={o.id} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Input value={o.title} onChange={(e) => setDraftSettings((s) => ({ ...s, offers: s.offers.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) }))} placeholder="Title" />
                    <Input value={o.couponCode || ''} onChange={(e) => setDraftSettings((s) => ({ ...s, offers: s.offers.map((x, i) => (i === idx ? { ...x, couponCode: e.target.value.toUpperCase() } : x)) }))} placeholder="Coupon code" />
                    <div className="flex items-center justify-end gap-2">
                      <Switch checked={o.active} onCheckedChange={(v) => setDraftSettings((s) => ({ ...s, offers: s.offers.map((x, i) => (i === idx ? { ...x, active: v } : x)) }))} />
                      <Button size="icon" variant="ghost" onClick={() => setDraftSettings((s) => ({ ...s, offers: s.offers.filter((_, i) => i !== idx) }))}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input value={o.description} onChange={(e) => setDraftSettings((s) => ({ ...s, offers: s.offers.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)) }))} placeholder="Description" />
                    <Input type="date" value={o.expiresAt ? o.expiresAt.slice(0, 10) : ''} onChange={(e) => setDraftSettings((s) => ({ ...s, offers: s.offers.map((x, i) => (i === idx ? { ...x, expiresAt: e.target.value ? new Date(e.target.value + 'T23:59:59Z').toISOString() : null } : x)) }))} />
                  </div>
                </div>
              ))}
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleSaveDraft}>Save Draft</Button>
                <Button onClick={handlePublish}>Publish Banners</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── USER SUBSCRIPTIONS ───────────────────────────────────── */}
        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assign Complimentary / Manual Subscription</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-4">
              <Input placeholder="Student email or UID" value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} />
              <Select value={assignPlanId} onValueChange={setAssignPlanId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {plans.filter((p) => !p.isFreeTier).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="number" min={1} value={assignDays} onChange={(e) => setAssignDays(Number(e.target.value))} placeholder="Days" />
              <Button onClick={handleAssignSubscription}>Assign Access</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Active & Historical Subscriptions ({subs.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {subs.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No subscriptions assigned yet.</p>
              ) : (
                subs.map((s) => {
                  const lc = getSubscriptionLifecycleState(s);
                  return (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                      <div>
                        <p className="font-semibold text-foreground">{s.userName} <span className="font-normal text-muted-foreground">({s.userEmail})</span></p>
                        <p className="text-xs text-muted-foreground">
                          Plan: <span className="font-medium uppercase">{s.planId}</span> · Status: {lc.status} · {lc.daysRemaining}d remaining
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleExtendSub(s, 30)}>+30d</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleRevokeSub(s)}>Revoke</Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Per-User Feature Overrides</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-5">
                <Input placeholder="User UID" value={overrideUserId} onChange={(e) => setOverrideUserId(e.target.value)} />
                <Select value={overrideFeatureKey} onValueChange={setOverrideFeatureKey}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{features.map((f) => <SelectItem key={f.featureKey} value={f.featureKey}>{f.name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={overrideAccessType} onValueChange={(v) => setOverrideAccessType(v as AccessType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ACCESS_TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="number" placeholder="Limit" value={overrideLimit} onChange={(e) => setOverrideLimit(e.target.value)} />
                <Button onClick={handleAddOverride}>Save Override</Button>
              </div>
              {overrides.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                  <span>{o.userId} → <span className="font-mono">{o.featureKey}</span>: {o.accessType}{o.limitValue != null ? ` (${o.limitValue})` : ''}</span>
                  <Button size="icon" variant="ghost" onClick={async () => { deleteUserOverride(o.id, actorId); await refreshAdminState(); }}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── PREVIEW & PUBLISH ────────────────────────────────────── */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><Eye className="h-4 w-4" /> Hero & Page Content (Draft)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label className="text-xs">Hero Heading</Label><Input value={draftSettings.hero.heading} onChange={(e) => setDraftSettings((s) => ({ ...s, hero: { ...s.hero, heading: e.target.value } }))} /></div>
                <div><Label className="text-xs">Highlight Word</Label><Input value={draftSettings.hero.highlightWord} onChange={(e) => setDraftSettings((s) => ({ ...s, hero: { ...s.hero, highlightWord: e.target.value } }))} /></div>
              </div>
              <div><Label className="text-xs">Hero Description</Label><Textarea rows={2} value={draftSettings.hero.description} onChange={(e) => setDraftSettings((s) => ({ ...s, hero: { ...s.hero, description: e.target.value } }))} /></div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1 rounded-lg border border-border p-1">
                  <Button size="sm" variant={previewDevice === 'desktop' ? 'secondary' : 'ghost'} onClick={() => setPreviewDevice('desktop')}><Monitor className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant={previewDevice === 'tablet' ? 'secondary' : 'ghost'} onClick={() => setPreviewDevice('tablet')}><Tablet className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant={previewDevice === 'mobile' ? 'secondary' : 'ghost'} onClick={() => setPreviewDevice('mobile')}><Smartphone className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant={previewDark ? 'secondary' : 'ghost'} onClick={() => setPreviewDark((d) => !d)}>{previewDark ? 'Dark' : 'Light'}</Button>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleSaveDraft}>Save Draft</Button>
                  <Button onClick={handlePublish}>Publish Live</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className={cn('mx-auto overflow-auto rounded-xl border border-border p-4 transition-all', previewDark ? 'dark bg-background' : 'bg-background', previewDevice === 'mobile' ? 'max-w-[390px]' : previewDevice === 'tablet' ? 'max-w-[768px]' : 'w-full')}>
            <PricingPageView
              plans={plans}
              durations={durations}
              features={features}
              entitlements={entitlements}
              coupons={coupons}
              settings={draftSettings}
              previewMode
              onSelectPlan={() => {}}
            />
          </div>
        </TabsContent>

        {/* ── GATEWAY & AUDIT LOGS ─────────────────────────────────── */}
        <TabsContent value="gateway" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><CreditCard className="h-4 w-4" /> Razorpay Public Settings</CardTitle>
              <CardDescription>
                For security, secret keys are stored exclusively in Supabase Edge Function secrets — never in browser localStorage.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                <p className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-4 w-4" /> Required Server Secrets (Supabase)</p>
                <p className="mt-1 font-mono">RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label className="text-xs">Merchant Name</Label><Input value={draftSettings.paymentPublicConfig.merchantName} onChange={(e) => setDraftSettings((s) => ({ ...s, paymentPublicConfig: { ...s.paymentPublicConfig, merchantName: e.target.value } }))} /></div>
                <div><Label className="text-xs">Checkout Theme Color</Label><Input type="color" value={draftSettings.paymentPublicConfig.themeColor} onChange={(e) => setDraftSettings((s) => ({ ...s, paymentPublicConfig: { ...s.paymentPublicConfig, themeColor: e.target.value } }))} /></div>
              </div>
              <Button onClick={handlePublish}><Save className="mr-1.5 h-4 w-4" /> Save Public Config</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><History className="h-4 w-4" /> Subscription Audit Logs ({auditLogs.length})</CardTitle>
            </CardHeader>
            <CardContent className="max-h-96 space-y-2 overflow-y-auto">
              {auditLogs.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No audit events recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="rounded-lg border border-border p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-foreground">{log.action}</span>
                      <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground">
                      Actor: {log.actorId} · Target: {log.targetType}/{log.targetId}
                      {log.reason ? ` · ${log.reason}` : ''}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PlansManager;
