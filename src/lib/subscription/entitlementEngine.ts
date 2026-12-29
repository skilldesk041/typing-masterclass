import {
  getAccessPeriodType,
  getCurrentPeriodKey,
  getSubscriptionLifecycleState,
} from './pricingEngine';
import type {
  EntitlementEvaluation,
  FeatureDefinition,
  FeatureUsageRecord,
  PlanEntitlement,
  SubscriptionPlan,
  UserEntitlementOverride,
  UserSubscription,
} from './types';

export function evaluateFeatureAccess(params: {
  isAuthenticated: boolean;
  featureKey: string;
  features: FeatureDefinition[];
  plans: SubscriptionPlan[];
  entitlements: PlanEntitlement[];
  subscription: UserSubscription | null;
  overrides?: UserEntitlementOverride[];
  usageRecords?: FeatureUsageRecord[];
  amount?: number;
  nowMs?: number;
}): EntitlementEvaluation {
  const nowMs = params.nowMs ?? Date.now();
  const amount = params.amount ?? 1;
  const feature = params.features.find((f) => f.featureKey === params.featureKey);
  const featureName = feature?.name || params.featureKey;

  const lifecycle = getSubscriptionLifecycleState(params.subscription, nowMs);
  const effectivePlanId = lifecycle.isActivePaid && params.subscription ? params.subscription.planId : 'free';
  const plan = params.plans.find((p) => p.id === effectivePlanId) || params.plans.find((p) => p.isFreeTier);
  const planId = plan?.id || 'free';
  const planName = plan?.name || 'Free';

  // Check active user override first
  const activeOverride = (params.overrides || []).find((o) => {
    if (o.featureKey !== params.featureKey) return false;
    if (o.expiresAt && new Date(o.expiresAt).getTime() <= nowMs) return false;
    return true;
  });

  const entitlement = params.entitlements.find(
    (e) => e.planId === planId && e.featureKey === params.featureKey
  );

  const accessType = activeOverride?.accessType ?? entitlement?.accessType ?? 'disabled';
  const limitValue = activeOverride ? activeOverride.limitValue ?? null : entitlement?.limitValue ?? null;
  const isOverride = Boolean(activeOverride);

  if (accessType === 'disabled') {
    return {
      allowed: false,
      featureKey: params.featureKey,
      featureName,
      accessType,
      planId,
      planName,
      subscriptionStatus: lifecycle.status,
      limit: 0,
      used: 0,
      remaining: 0,
      resetAt: null,
      isOverride,
      reason: lifecycle.status === 'expired' ? 'expired' : 'disabled',
    };
  }

  if (accessType === 'enabled' || accessType === 'unlimited') {
    return {
      allowed: true,
      featureKey: params.featureKey,
      featureName,
      accessType,
      planId,
      planName,
      subscriptionStatus: lifecycle.status,
      limit: null,
      used: 0,
      remaining: null,
      resetAt: null,
      isOverride,
      reason: 'ok',
    };
  }

  const periodType = getAccessPeriodType(accessType);
  if (!periodType || limitValue == null || limitValue < 0) {
    return {
      allowed: true,
      featureKey: params.featureKey,
      featureName,
      accessType,
      planId,
      planName,
      subscriptionStatus: lifecycle.status,
      limit: null,
      used: 0,
      remaining: null,
      resetAt: null,
      isOverride,
      reason: 'ok',
    };
  }

  const { periodKey, resetAt } = getCurrentPeriodKey(periodType, new Date(nowMs));
  const usageRecord = (params.usageRecords || []).find(
    (r) =>
      r.featureKey === params.featureKey &&
      r.periodType === periodType &&
      r.periodKey === periodKey
  );
  const used = usageRecord?.usedCount ?? 0;
  const remaining = Math.max(0, limitValue - used);
  const allowed = used + amount <= limitValue;

  return {
    allowed,
    featureKey: params.featureKey,
    featureName,
    accessType,
    planId,
    planName,
    subscriptionStatus: lifecycle.status,
    limit: limitValue,
    used,
    remaining,
    resetAt: usageRecord?.resetAt ?? resetAt,
    isOverride,
    reason: allowed ? 'ok' : 'limit_reached',
  };
}
