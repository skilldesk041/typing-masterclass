import { supabase } from '@/integrations/supabase/client';
import {
  DEFAULT_BILLING_DURATIONS,
  DEFAULT_COUPONS,
  DEFAULT_FEATURE_REGISTRY,
  DEFAULT_PLAN_ENTITLEMENTS,
  DEFAULT_PRICING_PAGE_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
} from './defaultCatalog';
import { getCurrentPeriodKey } from './pricingEngine';
import type {
  BillingDuration,
  Coupon,
  FeatureDefinition,
  FeatureUsageRecord,
  PaymentOrderRecord,
  PlanEntitlement,
  PricingPageSettings,
  SubscriptionAuditLog,
  SubscriptionCatalog,
  SubscriptionPlan,
  UserEntitlementOverride,
  UserSubscription,
} from './types';

const KEYS = {
  plans: 'tm_sub_plans_v1',
  durations: 'tm_sub_durations_v1',
  features: 'tm_sub_features_v1',
  entitlements: 'tm_sub_entitlements_v1',
  coupons: 'tm_sub_coupons_v1',
  publishedSettings: 'tm_sub_page_published_v1',
  draftSettings: 'tm_sub_page_draft_v1',
  subscriptions: 'tm_sub_user_subs_v1',
  overrides: 'tm_sub_overrides_v1',
  usage: 'tm_sub_usage_v1',
  orders: 'tm_sub_orders_v1',
  audit: 'tm_sub_audit_v1',
} as const;

const EVENT_NAME = 'tm-subscription-updated';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENT_NAME));
  }
}

export function onSubscriptionCatalogChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(EVENT_NAME, cb);
  return () => window.removeEventListener(EVENT_NAME, cb);
}

// ── Audit Logging ─────────────────────────────────────────────────────────────
export function getAuditLogs(): SubscriptionAuditLog[] {
  return readJson<SubscriptionAuditLog[]>(KEYS.audit, []);
}

export function appendAuditLog(
  entry: Omit<SubscriptionAuditLog, 'id' | 'createdAt'>
): SubscriptionAuditLog {
  const full: SubscriptionAuditLog = {
    ...entry,
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const all = getAuditLogs();
  all.unshift(full);
  writeJson(KEYS.audit, all.slice(0, 500));
  return full;
}

// ── Catalog Reads (Supabase-first with clean local fallback) ─────────────────
export function getLocalPlans(): SubscriptionPlan[] {
  return readJson<SubscriptionPlan[]>(KEYS.plans, DEFAULT_SUBSCRIPTION_PLANS).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
}
export function saveLocalPlans(plans: SubscriptionPlan[], actorId = 'admin'): void {
  const prev = getLocalPlans();
  writeJson(KEYS.plans, plans);
  appendAuditLog({
    actorId,
    action: 'plans.updated',
    targetType: 'subscription_plans',
    targetId: 'catalog',
    beforeState: { count: prev.length },
    afterState: { count: plans.length },
  });
}

export function getLocalDurations(): BillingDuration[] {
  return readJson<BillingDuration[]>(KEYS.durations, DEFAULT_BILLING_DURATIONS).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
}
export function saveLocalDurations(durations: BillingDuration[], actorId = 'admin'): void {
  writeJson(KEYS.durations, durations);
  appendAuditLog({
    actorId,
    action: 'durations.updated',
    targetType: 'billing_durations',
    targetId: 'catalog',
    afterState: { count: durations.length },
  });
}

export function getLocalFeatures(): FeatureDefinition[] {
  return readJson<FeatureDefinition[]>(KEYS.features, DEFAULT_FEATURE_REGISTRY).sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
}
export function saveLocalFeatures(features: FeatureDefinition[], actorId = 'admin'): void {
  writeJson(KEYS.features, features);
  appendAuditLog({
    actorId,
    action: 'features.updated',
    targetType: 'feature_registry',
    targetId: 'catalog',
    afterState: { count: features.length },
  });
}

export function getLocalEntitlements(): PlanEntitlement[] {
  return readJson<PlanEntitlement[]>(KEYS.entitlements, DEFAULT_PLAN_ENTITLEMENTS);
}
export function saveLocalEntitlements(entitlements: PlanEntitlement[], actorId = 'admin'): void {
  writeJson(KEYS.entitlements, entitlements);
  appendAuditLog({
    actorId,
    action: 'entitlements.updated',
    targetType: 'plan_entitlements',
    targetId: 'matrix',
    afterState: { count: entitlements.length },
  });
}

export function getLocalCoupons(): Coupon[] {
  return readJson<Coupon[]>(KEYS.coupons, DEFAULT_COUPONS);
}
export function saveLocalCoupons(coupons: Coupon[], actorId = 'admin'): void {
  writeJson(KEYS.coupons, coupons);
  appendAuditLog({
    actorId,
    action: 'coupons.updated',
    targetType: 'coupons',
    targetId: 'catalog',
    afterState: { count: coupons.length },
  });
}

export function getPublishedPageSettings(): PricingPageSettings {
  return readJson<PricingPageSettings>(KEYS.publishedSettings, DEFAULT_PRICING_PAGE_SETTINGS);
}
export function getDraftPageSettings(): PricingPageSettings {
  const existing = localStorage.getItem(KEYS.draftSettings);
  if (existing) {
    try {
      return JSON.parse(existing) as PricingPageSettings;
    } catch {
      // fall through
    }
  }
  return { ...getPublishedPageSettings(), id: 'draft', isPublished: false };
}
export function saveDraftPageSettings(settings: PricingPageSettings): void {
  writeJson(KEYS.draftSettings, {
    ...settings,
    id: 'draft',
    isPublished: false,
    updatedAt: new Date().toISOString(),
  });
}
export function publishPageSettings(settings: PricingPageSettings, actorId = 'admin'): void {
  const published: PricingPageSettings = {
    ...settings,
    id: 'published',
    isPublished: true,
    updatedAt: new Date().toISOString(),
  };
  writeJson(KEYS.publishedSettings, published);
  writeJson(KEYS.draftSettings, { ...published, id: 'draft', isPublished: false });
  appendAuditLog({
    actorId,
    action: 'pricing_page.published',
    targetType: 'pricing_page_settings',
    targetId: 'published',
    afterState: { heading: published.hero.heading, offers: published.offers.length },
  });
}

// Fetch live catalog from Supabase if migration exists; otherwise return local catalog
export async function fetchSubscriptionCatalog(): Promise<SubscriptionCatalog> {
  try {
    const db = supabase as unknown as {
      from: (table: string) => {
        select: (cols: string) => Promise<{ data: Record<string, unknown>[] | null; error: unknown }>;
      };
    };

    const [plansRes, durRes, featRes, entRes, settingsRes] = await Promise.all([
      db.from('subscription_plans').select('*'),
      db.from('billing_durations').select('*'),
      db.from('feature_registry').select('*'),
      db.from('plan_entitlements').select('*'),
      db.from('pricing_page_settings').select('*'),
    ]);

    if (
      !plansRes.error &&
      !durRes.error &&
      !featRes.error &&
      !entRes.error &&
      plansRes.data &&
      plansRes.data.length > 0
    ) {
      const plans: SubscriptionPlan[] = plansRes.data
        .map((r) => ({
          id: String(r.id),
          slug: String(r.slug),
          name: String(r.name),
          tagline: String(r.tagline || ''),
          description: String(r.description || ''),
          icon: String(r.icon || 'rocket'),
          accentColor: String(r.accent_color || '#3b82f6'),
          gradientClass: String(r.gradient_class || 'from-blue-500 to-cyan-500'),
          badgeText: r.badge_text ? String(r.badge_text) : undefined,
          originalPriceMonthly: Number(r.original_price_monthly || 0),
          sellingPriceMonthly: Number(r.selling_price_monthly || 0),
          currency: String(r.currency || 'INR'),
          displayOrder: Number(r.display_order || 0),
          isRecommended: Boolean(r.is_recommended),
          isVisible: Boolean(r.is_visible),
          isActive: Boolean(r.is_active),
          isArchived: Boolean(r.is_archived),
          isFreeTier: Boolean(r.is_free_tier),
          currentVersion: Number(r.current_version || 1),
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const durations: BillingDuration[] = (durRes.data || [])
        .map((r) => ({
          id: String(r.id),
          label: String(r.label),
          months: Number(r.months),
          discountPercent: Number(r.discount_percent || 0),
          badgeText: r.badge_text ? String(r.badge_text) : undefined,
          displayOrder: Number(r.display_order || 0),
          isActive: Boolean(r.is_active),
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const features: FeatureDefinition[] = (featRes.data || [])
        .map((r) => ({
          featureKey: String(r.feature_key),
          name: String(r.name),
          description: String(r.description || ''),
          category: String(r.category || 'General'),
          unitLabel: r.unit_label ? String(r.unit_label) : undefined,
          comparisonVisible: Boolean(r.comparison_visible),
          displayOrder: Number(r.display_order || 0),
          isActive: Boolean(r.is_active),
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const entitlements: PlanEntitlement[] = (entRes.data || []).map((r) => ({
        planId: String(r.plan_id),
        featureKey: String(r.feature_key),
        accessType: r.access_type as PlanEntitlement['accessType'],
        limitValue: r.limit_value != null ? Number(r.limit_value) : null,
        displayValue: r.display_value ? String(r.display_value) : undefined,
        showOnCard: Boolean(r.show_on_card),
        cardLabel: r.card_label ? String(r.card_label) : undefined,
        displayOrder: Number(r.display_order || 0),
      }));

      const pubRow = (settingsRes.data || []).find((s) => s.id === 'published');
      const localPub = getPublishedPageSettings();
      const pageSettings: PricingPageSettings = pubRow
        ? {
            id: 'published',
            isPublished: true,
            hero: (pubRow.hero as PricingPageSettings['hero']) || localPub.hero,
            offers: (pubRow.offers as PricingPageSettings['offers']) || localPub.offers,
            whyUpgrade: (pubRow.why_upgrade as PricingPageSettings['whyUpgrade']) || localPub.whyUpgrade,
            faqs: (pubRow.faqs as PricingPageSettings['faqs']) || localPub.faqs,
            trustItems: (pubRow.trust_items as PricingPageSettings['trustItems']) || localPub.trustItems,
            finalCta: (pubRow.final_cta as PricingPageSettings['finalCta']) || localPub.finalCta,
            paymentPublicConfig:
              (pubRow.payment_public_config as PricingPageSettings['paymentPublicConfig']) ||
              localPub.paymentPublicConfig,
            updatedAt: String(pubRow.updated_at || new Date().toISOString()),
          }
        : localPub;

      return {
        plans,
        durations: durations.length > 0 ? durations : getLocalDurations(),
        features: features.length > 0 ? features : getLocalFeatures(),
        entitlements: entitlements.length > 0 ? entitlements : getLocalEntitlements(),
        coupons: getLocalCoupons(),
        pageSettings,
        source: 'supabase',
      };
    }
  } catch {
    // Migration not yet applied or offline — fall back cleanly to cached catalog
  }

  return {
    plans: getLocalPlans(),
    durations: getLocalDurations(),
    features: getLocalFeatures(),
    entitlements: getLocalEntitlements(),
    coupons: getLocalCoupons(),
    pageSettings: getPublishedPageSettings(),
    source: 'local_fallback',
  };
}

// ── User Subscriptions & Overrides ───────────────────────────────────────────
export function getAllUserSubscriptions(): UserSubscription[] {
  return readJson<UserSubscription[]>(KEYS.subscriptions, []);
}

export function getUserSubscription(userId: string): UserSubscription | null {
  const subs = getAllUserSubscriptions()
    .filter((s) => s.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return subs[0] || null;
}

export function upsertUserSubscription(
  sub: UserSubscription,
  actorId = 'admin',
  reason = 'Admin subscription update'
): void {
  const all = getAllUserSubscriptions();
  const idx = all.findIndex((s) => s.id === sub.id);
  const before = idx >= 0 ? all[idx] : null;
  const updated: UserSubscription = { ...sub, updatedAt: new Date().toISOString() };
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeJson(KEYS.subscriptions, all);
  appendAuditLog({
    actorId,
    action: before ? 'subscription.updated' : 'subscription.created',
    targetType: 'user_subscriptions',
    targetId: updated.id,
    beforeState: before,
    afterState: updated,
    reason,
  });
}

export function getAllOverrides(): UserEntitlementOverride[] {
  return readJson<UserEntitlementOverride[]>(KEYS.overrides, []);
}

export function getUserOverrides(userId: string): UserEntitlementOverride[] {
  return getAllOverrides().filter((o) => o.userId === userId);
}

export function saveUserOverride(
  override: UserEntitlementOverride,
  actorId = 'admin'
): void {
  const all = getAllOverrides();
  const idx = all.findIndex(
    (o) => o.userId === override.userId && o.featureKey === override.featureKey
  );
  if (idx >= 0) all[idx] = override;
  else all.unshift(override);
  writeJson(KEYS.overrides, all);
  appendAuditLog({
    actorId,
    action: 'override.saved',
    targetType: 'user_entitlement_overrides',
    targetId: `${override.userId}::${override.featureKey}`,
    afterState: override,
    reason: override.reason,
  });
}

export function deleteUserOverride(id: string, actorId = 'admin'): void {
  const all = getAllOverrides();
  const target = all.find((o) => o.id === id);
  writeJson(
    KEYS.overrides,
    all.filter((o) => o.id !== id)
  );
  if (target) {
    appendAuditLog({
      actorId,
      action: 'override.deleted',
      targetType: 'user_entitlement_overrides',
      targetId: `${target.userId}::${target.featureKey}`,
      beforeState: target,
    });
  }
}

// ── Feature Usage Counters ───────────────────────────────────────────────────
export function getAllUsageRecords(): FeatureUsageRecord[] {
  return readJson<FeatureUsageRecord[]>(KEYS.usage, []);
}

export function getUserUsageRecords(userId: string): FeatureUsageRecord[] {
  return getAllUsageRecords().filter((u) => u.userId === userId);
}

export function incrementLocalUsage(
  userId: string,
  featureKey: string,
  periodType: FeatureUsageRecord['periodType'],
  amount = 1
): FeatureUsageRecord {
  const { periodKey, resetAt } = getCurrentPeriodKey(periodType);
  const all = getAllUsageRecords();
  const idx = all.findIndex(
    (u) =>
      u.userId === userId &&
      u.featureKey === featureKey &&
      u.periodType === periodType &&
      u.periodKey === periodKey
  );
  if (idx >= 0) {
    all[idx] = { ...all[idx], usedCount: all[idx].usedCount + amount, resetAt };
    writeJson(KEYS.usage, all);
    return all[idx];
  }
  const created: FeatureUsageRecord = {
    userId,
    featureKey,
    periodType,
    periodKey,
    usedCount: amount,
    resetAt,
  };
  all.push(created);
  writeJson(KEYS.usage, all);
  return created;
}

// ── Orders & Payment Gateway (Server Edge Functions) ─────────────────────────
export function getAllPaymentOrders(): PaymentOrderRecord[] {
  return readJson<PaymentOrderRecord[]>(KEYS.orders, []);
}

export function getUserPaymentOrders(userId: string): PaymentOrderRecord[] {
  return getAllPaymentOrders().filter((o) => o.userId === userId);
}

export interface ServerOrderResponse {
  ok: boolean;
  code?: string;
  error?: string;
  orderId?: string;
  razorpayOrderId?: string;
  amount?: number;
  currency?: string;
  keyId?: string;
  breakdown?: {
    originalAmount: number;
    durationDiscount: number;
    couponDiscount: number;
    subtotal: number;
    gstAmount: number;
    totalAmount: number;
    couponCode: string | null;
  };
}

export async function createRazorpayOrderViaServer(params: {
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  durationId: string;
  couponCode?: string;
  idempotencyKey?: string;
}): Promise<ServerOrderResponse> {
  try {
    const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
      body: params,
    });
    if (error) {
      return {
        ok: false,
        code: 'EDGE_FUNCTION_UNAVAILABLE',
        error:
          'Payment server function (create-razorpay-order) is not deployed or RAZORPAY_KEY_SECRET is missing. Deploy the Supabase Edge Function to enable live checkout.',
      };
    }
    if (data?.error) {
      return { ok: false, code: data.code, error: data.error };
    }
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: err instanceof Error ? err.message : 'Unable to reach payment server',
    };
  }
}

export async function verifyRazorpayPaymentViaServer(params: {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{ ok: boolean; verified?: boolean; error?: string; invoiceNumber?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
      body: params,
    });
    if (error || !data?.verified) {
      return {
        ok: false,
        verified: false,
        error: data?.error || error?.message || 'Server signature verification failed',
      };
    }
    return {
      ok: true,
      verified: true,
      invoiceNumber: data.invoiceNumber,
    };
  } catch (err) {
    return {
      ok: false,
      verified: false,
      error: err instanceof Error ? err.message : 'Verification request failed',
    };
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    const win = window as unknown as { Razorpay?: unknown };
    if (win.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}
