import type {
  AccessType,
  BillingDuration,
  CalculatedPrice,
  Coupon,
  FeatureDefinition,
  PlanEntitlement,
  PromotionalOffer,
  SubscriptionPlan,
  SubscriptionStatus,
  UserSubscription,
} from './types';

export const GST_RATE = 0.18;

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  error?: string;
}

export function validateCouponForOrder(params: {
  code: string;
  coupons: Coupon[];
  planId: string;
  durationId: string;
  orderSubtotal: number;
  userRedemptionCount?: number;
  hasPreviousPurchase?: boolean;
  nowMs?: number;
}): CouponValidationResult {
  const normalized = params.code.trim().toUpperCase();
  if (!normalized) return { valid: false, error: 'Enter a coupon code' };

  const coupon = params.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) return { valid: false, error: 'Invalid coupon code' };
  if (!coupon.isActive) return { valid: false, error: 'Coupon is currently inactive' };

  const now = params.nowMs ?? Date.now();
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > now) {
    return { valid: false, error: 'Coupon is not active yet' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now) {
    return { valid: false, error: 'Coupon has expired' };
  }
  if (coupon.applicablePlanIds.length > 0 && !coupon.applicablePlanIds.includes(params.planId)) {
    return { valid: false, error: 'Coupon is not valid for this plan' };
  }
  if (
    coupon.applicableDurationIds.length > 0 &&
    !coupon.applicableDurationIds.includes(params.durationId)
  ) {
    return { valid: false, error: 'Coupon is not valid for this billing duration' };
  }
  if (params.orderSubtotal < coupon.minPurchaseAmount) {
    return {
      valid: false,
      error: `Minimum purchase of ₹${coupon.minPurchaseAmount} required`,
    };
  }
  if (
    coupon.maxTotalRedemptions != null &&
    coupon.currentRedemptions >= coupon.maxTotalRedemptions
  ) {
    return { valid: false, error: 'Coupon redemption limit reached' };
  }
  if (
    params.userRedemptionCount != null &&
    params.userRedemptionCount >= coupon.maxPerUserRedemptions
  ) {
    return { valid: false, error: 'You have already used this coupon' };
  }
  if (coupon.firstPurchaseOnly && params.hasPreviousPurchase) {
    return { valid: false, error: 'Coupon is valid on first purchase only' };
  }

  return { valid: true, coupon };
}

export function calculateSubscriptionPrice(params: {
  plan: SubscriptionPlan;
  duration: BillingDuration;
  couponCode?: string;
  coupons?: Coupon[];
  userRedemptionCount?: number;
  hasPreviousPurchase?: boolean;
  includeGst?: boolean;
  nowMs?: number;
}): CalculatedPrice {
  const { plan, duration } = params;
  const now = params.nowMs ?? Date.now();
  const originalMonthlyTotal =
    Math.max(plan.originalPriceMonthly, plan.sellingPriceMonthly) * duration.months;
  const sellingMonthlyTotal = plan.sellingPriceMonthly * duration.months;
  const durationDiscountPercent = Number(duration.discountPercent) || 0;
  const durationDiscount = Math.round((sellingMonthlyTotal * durationDiscountPercent) / 100);
  const afterDurationTotal = Math.max(0, sellingMonthlyTotal - durationDiscount);

  let couponDiscount = 0;
  let couponValid = false;
  let couponMessage: string | undefined;

  if (params.couponCode && params.coupons) {
    const result = validateCouponForOrder({
      code: params.couponCode,
      coupons: params.coupons,
      planId: plan.id,
      durationId: duration.id,
      orderSubtotal: afterDurationTotal,
      userRedemptionCount: params.userRedemptionCount,
      hasPreviousPurchase: params.hasPreviousPurchase,
      nowMs: now,
    });
    if (result.valid && result.coupon) {
      couponValid = true;
      const c = result.coupon;
      if (c.discountType === 'percentage') {
        couponDiscount = Math.round((afterDurationTotal * c.discountValue) / 100);
        couponMessage = `${c.discountValue}% off applied`;
      } else {
        couponDiscount = Math.round(c.discountValue);
        couponMessage = `₹${c.discountValue} off applied`;
      }
      if (c.maxDiscount != null && c.maxDiscount > 0) {
        couponDiscount = Math.min(couponDiscount, c.maxDiscount);
      }
      couponDiscount = Math.min(couponDiscount, afterDurationTotal);
    } else {
      couponMessage = result.error;
    }
  }

  const subtotal = Math.max(0, afterDurationTotal - couponDiscount);
  const applyGst = params.includeGst ?? true;
  const gstAmount = applyGst ? Math.round(subtotal * GST_RATE) : 0;
  const totalPayable = subtotal + gstAmount;
  const effectiveMonthlyPrice =
    duration.months > 0 ? Math.round(subtotal / duration.months) : subtotal;
  const totalSavings = Math.max(0, originalMonthlyTotal - subtotal);
  const validityDays = duration.months * 30;
  const validityExpiresAt = new Date(now + validityDays * 24 * 60 * 60 * 1000).toISOString();

  return {
    originalMonthlyTotal,
    sellingMonthlyTotal,
    durationDiscount,
    durationDiscountPercent,
    afterDurationTotal,
    couponDiscount,
    couponValid,
    couponMessage,
    subtotal,
    gstAmount,
    gstRatePercent: applyGst ? Math.round(GST_RATE * 100) : 0,
    totalPayable,
    effectiveMonthlyPrice,
    totalSavings,
    validityDays,
    validityExpiresAt,
  };
}

export function isOfferActive(offer: PromotionalOffer, nowMs: number = Date.now()): boolean {
  if (!offer.active) return false;
  if (offer.startsAt && new Date(offer.startsAt).getTime() > nowMs) return false;
  if (offer.expiresAt && new Date(offer.expiresAt).getTime() <= nowMs) return false;
  return true;
}

export function formatEntitlementDisplay(
  entitlement: PlanEntitlement | undefined,
  feature?: FeatureDefinition
): { label: string; isBoolean: boolean; value?: boolean } {
  if (!entitlement || entitlement.accessType === 'disabled') {
    return { label: 'Not available', isBoolean: true, value: false };
  }
  if (entitlement.displayValue) {
    return { label: entitlement.displayValue, isBoolean: false };
  }
  const unit = feature?.unitLabel ? ` ${feature.unitLabel}` : '';
  switch (entitlement.accessType) {
    case 'enabled':
      return { label: 'Available', isBoolean: true, value: true };
    case 'unlimited':
      return { label: 'Unlimited', isBoolean: false };
    case 'daily_limit':
      return { label: `${entitlement.limitValue ?? 0}${unit}/day`, isBoolean: false };
    case 'weekly_limit':
      return { label: `${entitlement.limitValue ?? 0}${unit}/week`, isBoolean: false };
    case 'monthly_limit':
      return { label: `${entitlement.limitValue ?? 0}${unit}/month`, isBoolean: false };
    case 'per_subscription_limit':
      return { label: `${entitlement.limitValue ?? 0}${unit}`, isBoolean: false };
    case 'duration_limit':
      return { label: `${entitlement.limitValue ?? 0} min/day`, isBoolean: false };
    default:
      return { label: 'Not available', isBoolean: true, value: false };
  }
}

export function getAccessPeriodType(
  accessType: AccessType
): 'daily' | 'weekly' | 'monthly' | 'per_subscription' | 'duration' | null {
  switch (accessType) {
    case 'daily_limit':
      return 'daily';
    case 'weekly_limit':
      return 'weekly';
    case 'monthly_limit':
      return 'monthly';
    case 'per_subscription_limit':
      return 'per_subscription';
    case 'duration_limit':
      return 'duration';
    default:
      return null;
  }
}

export interface ComparisonRow {
  feature: FeatureDefinition;
  values: Record<string, { label: string; isBoolean: boolean; value?: boolean }>;
}

export function buildComparisonMatrix(
  features: FeatureDefinition[],
  plans: SubscriptionPlan[],
  entitlements: PlanEntitlement[]
): ComparisonRow[] {
  const entMap = new Map<string, PlanEntitlement>();
  for (const e of entitlements) {
    entMap.set(`${e.planId}::${e.featureKey}`, e);
  }

  return features
    .filter((f) => f.isActive && f.comparisonVisible)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((feature) => {
      const values: Record<string, { label: string; isBoolean: boolean; value?: boolean }> = {};
      for (const plan of plans) {
        const ent = entMap.get(`${plan.id}::${feature.featureKey}`);
        values[plan.id] = formatEntitlementDisplay(ent, feature);
      }
      return { feature, values };
    });
}

export function getSubscriptionLifecycleState(
  sub: UserSubscription | null,
  nowMs: number = Date.now()
): { status: SubscriptionStatus; isActivePaid: boolean; daysRemaining: number } {
  if (!sub || sub.status === 'free') {
    return { status: 'free', isActivePaid: false, daysRemaining: 0 };
  }
  if (sub.status === 'revoked' || sub.status === 'refunded' || sub.status === 'cancelled') {
    return { status: sub.status, isActivePaid: false, daysRemaining: 0 };
  }
  if (sub.status === 'pending') {
    return { status: 'pending', isActivePaid: false, daysRemaining: 0 };
  }
  if (sub.expiresAt) {
    const expiryMs = new Date(sub.expiresAt).getTime();
    const graceMs = sub.graceUntil ? new Date(sub.graceUntil).getTime() : expiryMs;
    if (nowMs > graceMs) {
      return { status: 'expired', isActivePaid: false, daysRemaining: 0 };
    }
    const daysRemaining = Math.max(0, Math.ceil((expiryMs - nowMs) / (1000 * 60 * 60 * 24)));
    return { status: 'active', isActivePaid: true, daysRemaining };
  }
  return { status: sub.status, isActivePaid: sub.status === 'active', daysRemaining: 0 };
}

export function getCurrentPeriodKey(
  periodType: 'daily' | 'weekly' | 'monthly' | 'per_subscription' | 'duration',
  now: Date = new Date()
): { periodKey: string; resetAt: string | null } {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');

  if (periodType === 'daily' || periodType === 'duration') {
    const reset = new Date(Date.UTC(y, now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
    return { periodKey: `${y}-${m}-${d}`, resetAt: reset.toISOString() };
  }
  if (periodType === 'monthly') {
    const reset = new Date(Date.UTC(y, now.getUTCMonth() + 1, 1, 0, 0, 0));
    return { periodKey: `${y}-${m}`, resetAt: reset.toISOString() };
  }
  if (periodType === 'weekly') {
    const day = now.getUTCDay() || 7;
    const monday = new Date(Date.UTC(y, now.getUTCMonth(), now.getUTCDate() - day + 1));
    const nextMonday = new Date(monday.getTime() + 7 * 24 * 60 * 60 * 1000);
    const wy = monday.getUTCFullYear();
    const wm = String(monday.getUTCMonth() + 1).padStart(2, '0');
    const wd = String(monday.getUTCDate()).padStart(2, '0');
    return { periodKey: `${wy}-${wm}-${wd}`, resetAt: nextMonday.toISOString() };
  }
  return { periodKey: 'active', resetAt: null };
}
