import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BILLING_DURATIONS,
  DEFAULT_COUPONS,
  DEFAULT_FEATURE_REGISTRY,
  DEFAULT_PLAN_ENTITLEMENTS,
  DEFAULT_SUBSCRIPTION_PLANS,
} from './defaultCatalog';
import {
  buildComparisonMatrix,
  calculateSubscriptionPrice,
  getCurrentPeriodKey,
  getSubscriptionLifecycleState,
  isOfferActive,
  validateCouponForOrder,
} from './pricingEngine';
import { evaluateFeatureAccess } from './entitlementEngine';
import type { UserSubscription } from './types';

describe('calculateSubscriptionPrice', () => {
  const pro = DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.id === 'pro')!;
  const dur1m = DEFAULT_BILLING_DURATIONS.find((d) => d.id === 'dur_1m')!;
  const dur12m = DEFAULT_BILLING_DURATIONS.find((d) => d.id === 'dur_12m')!;

  it('calculates 1-month Pro price with GST accurately', () => {
    const res = calculateSubscriptionPrice({ plan: pro, duration: dur1m, includeGst: true });
    expect(res.sellingMonthlyTotal).toBe(99);
    expect(res.durationDiscount).toBe(0);
    expect(res.subtotal).toBe(99);
    expect(res.gstAmount).toBe(18);
    expect(res.totalPayable).toBe(117);
    expect(res.effectiveMonthlyPrice).toBe(99);
    expect(res.validityDays).toBe(30);
  });

  it('applies 12-month 25% duration discount', () => {
    const res = calculateSubscriptionPrice({ plan: pro, duration: dur12m, includeGst: true });
    expect(res.sellingMonthlyTotal).toBe(1188);
    expect(res.durationDiscount).toBe(297);
    expect(res.afterDurationTotal).toBe(891);
    expect(res.effectiveMonthlyPrice).toBe(74);
    expect(res.validityDays).toBe(360);
  });

  it('applies valid percentage coupon with max cap', () => {
    const res = calculateSubscriptionPrice({
      plan: pro,
      duration: dur12m,
      couponCode: 'STUDENT50',
      coupons: DEFAULT_COUPONS,
      includeGst: false,
    });
    expect(res.couponValid).toBe(true);
    expect(res.couponDiscount).toBe(75); // capped at maxDiscount
    expect(res.subtotal).toBe(816);
  });
});

describe('validateCouponForOrder', () => {
  it('rejects expired coupons', () => {
    const result = validateCouponForOrder({
      code: 'EXPIRED10',
      coupons: [
        {
          ...DEFAULT_COUPONS[0],
          code: 'EXPIRED10',
          expiresAt: new Date('2020-01-01').toISOString(),
        },
      ],
      planId: 'pro',
      durationId: 'dur_1m',
      orderSubtotal: 99,
    });
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/expired/i);
  });

  it('rejects coupons inapplicable to selected plan', () => {
    const result = validateCouponForOrder({
      code: 'ELITE10',
      coupons: DEFAULT_COUPONS,
      planId: 'basic',
      durationId: 'dur_1m',
      orderSubtotal: 49,
    });
    expect(result.valid).toBe(false);
  });
});

describe('isOfferActive', () => {
  it('hides expired offers', () => {
    expect(
      isOfferActive(
        {
          id: 'o1',
          title: 'Old',
          description: '',
          badge: 'OLD',
          active: true,
          bannerColor: '',
          expiresAt: new Date(Date.now() - 1000).toISOString(),
          applicablePlanIds: [],
          applicableDurationIds: [],
        },
        Date.now()
      )
    ).toBe(false);
  });
});

describe('buildComparisonMatrix', () => {
  it('generates rows dynamically from feature registry and entitlements', () => {
    const rows = buildComparisonMatrix(
      DEFAULT_FEATURE_REGISTRY,
      DEFAULT_SUBSCRIPTION_PLANS,
      DEFAULT_PLAN_ENTITLEMENTS
    );
    const examRow = rows.find((r) => r.feature.featureKey === 'exam.advanced');
    expect(examRow).toBeDefined();
    expect(examRow?.values.basic.label).toBe('5/day');
    expect(examRow?.values.pro.label).toBe('Unlimited');
  });
});

describe('evaluateFeatureAccess', () => {
  const activeBasicSub: UserSubscription = {
    id: 'sub1',
    userId: 'u1',
    userEmail: 'test@example.com',
    userName: 'Test',
    planId: 'basic',
    planVersion: 1,
    durationMonths: 1,
    status: 'active',
    startAt: new Date(Date.now() - 86400000).toISOString(),
    expiresAt: new Date(Date.now() + 29 * 86400000).toISOString(),
    autoRenew: false,
    amountPaid: 49,
    currency: 'INR',
    isComplimentary: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it('blocks Basic user once daily exam limit (5) is reached', () => {
    const { periodKey } = getCurrentPeriodKey('daily');
    const result = evaluateFeatureAccess({
      isAuthenticated: true,
      featureKey: 'exam.advanced',
      features: DEFAULT_FEATURE_REGISTRY,
      plans: DEFAULT_SUBSCRIPTION_PLANS,
      entitlements: DEFAULT_PLAN_ENTITLEMENTS,
      subscription: activeBasicSub,
      usageRecords: [
        {
          userId: 'u1',
          featureKey: 'exam.advanced',
          periodType: 'daily',
          periodKey,
          usedCount: 5,
        },
      ],
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('limit_reached');
    expect(result.remaining).toBe(0);
  });

  it('allows access via active user-specific override', () => {
    const result = evaluateFeatureAccess({
      isAuthenticated: true,
      featureKey: 'exam.cpct',
      features: DEFAULT_FEATURE_REGISTRY,
      plans: DEFAULT_SUBSCRIPTION_PLANS,
      entitlements: DEFAULT_PLAN_ENTITLEMENTS,
      subscription: activeBasicSub,
      overrides: [
        {
          id: 'ovr1',
          userId: 'u1',
          featureKey: 'exam.cpct',
          accessType: 'unlimited',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    expect(result.allowed).toBe(true);
    expect(result.isOverride).toBe(true);
  });

  it('downgrades expired subscription to Free tier', () => {
    const expiredSub: UserSubscription = {
      ...activeBasicSub,
      expiresAt: new Date(Date.now() - 86400000).toISOString(),
    };
    const lc = getSubscriptionLifecycleState(expiredSub);
    expect(lc.status).toBe('expired');
    expect(lc.isActivePaid).toBe(false);
  });
});
