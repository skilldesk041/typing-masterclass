import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { useStudent } from '@/contexts/StudentContext';
import {
  DEFAULT_BILLING_DURATIONS,
  DEFAULT_COUPONS,
  DEFAULT_FEATURE_REGISTRY,
  DEFAULT_PLAN_ENTITLEMENTS,
  DEFAULT_PRICING_PAGE_SETTINGS,
  DEFAULT_SUBSCRIPTION_PLANS,
  evaluateFeatureAccess,
  fetchSubscriptionCatalog,
  getAccessPeriodType,
  getSubscriptionLifecycleState,
  getUserOverrides,
  getUserSubscription,
  getUserUsageRecords,
  incrementLocalUsage,
  onSubscriptionCatalogChange,
  type BillingDuration,
  type Coupon,
  type EntitlementEvaluation,
  type FeatureDefinition,
  type FeatureUsageRecord,
  type PlanEntitlement,
  type PricingPageSettings,
  type SubscriptionCatalog,
  type SubscriptionPlan,
  type SubscriptionStatus,
  type UserEntitlementOverride,
  type UserSubscription,
} from '@/lib/subscription';

interface SubscriptionContextType {
  loading: boolean;
  catalogSource: 'supabase' | 'local_fallback';
  plans: SubscriptionPlan[];
  durations: BillingDuration[];
  features: FeatureDefinition[];
  entitlements: PlanEntitlement[];
  coupons: Coupon[];
  pageSettings: PricingPageSettings;
  subscription: UserSubscription | null;
  currentPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  daysRemaining: number;
  overrides: UserEntitlementOverride[];
  usageRecords: FeatureUsageRecord[];
  refreshCatalog: () => Promise<void>;
  checkAccess: (featureKey: string, amount?: number) => EntitlementEvaluation;
  consumeFeature: (featureKey: string, amount?: number) => EntitlementEvaluation;
  limitModalState: EntitlementEvaluation | null;
  openLimitModal: (evaluation: EntitlementEvaluation) => void;
  closeLimitModal: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isLoggedIn } = useStudent();
  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState<SubscriptionCatalog>({
    plans: DEFAULT_SUBSCRIPTION_PLANS,
    durations: DEFAULT_BILLING_DURATIONS,
    features: DEFAULT_FEATURE_REGISTRY,
    entitlements: DEFAULT_PLAN_ENTITLEMENTS,
    coupons: DEFAULT_COUPONS,
    pageSettings: DEFAULT_PRICING_PAGE_SETTINGS,
    source: 'local_fallback',
  });
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [overrides, setOverrides] = useState<UserEntitlementOverride[]>([]);
  const [usageRecords, setUsageRecords] = useState<FeatureUsageRecord[]>([]);
  const [limitModalState, setLimitModalState] = useState<EntitlementEvaluation | null>(null);

  const refreshCatalog = useCallback(async () => {
    const next = await fetchSubscriptionCatalog();
    setCatalog(next);
    if (user?.uid) {
      setSubscription(getUserSubscription(user.uid));
      setOverrides(getUserOverrides(user.uid));
      setUsageRecords(getUserUsageRecords(user.uid));
    } else {
      setSubscription(null);
      setOverrides([]);
      setUsageRecords([]);
    }
    setLoading(false);
  }, [user?.uid]);

  useEffect(() => {
    refreshCatalog();
    const unsub = onSubscriptionCatalogChange(() => {
      refreshCatalog();
    });
    return unsub;
  }, [refreshCatalog]);

  const lifecycle = useMemo(() => getSubscriptionLifecycleState(subscription), [subscription]);

  const currentPlan = useMemo(() => {
    const targetId = lifecycle.isActivePaid && subscription ? subscription.planId : 'free';
    return (
      catalog.plans.find((p) => p.id === targetId) ||
      catalog.plans.find((p) => p.isFreeTier) ||
      DEFAULT_SUBSCRIPTION_PLANS[0]
    );
  }, [catalog.plans, lifecycle.isActivePaid, subscription]);

  const checkAccess = useCallback(
    (featureKey: string, amount = 1): EntitlementEvaluation => {
      return evaluateFeatureAccess({
        isAuthenticated: isLoggedIn,
        featureKey,
        features: catalog.features,
        plans: catalog.plans,
        entitlements: catalog.entitlements,
        subscription,
        overrides,
        usageRecords,
        amount,
      });
    },
    [catalog.entitlements, catalog.features, catalog.plans, isLoggedIn, overrides, subscription, usageRecords]
  );

  const consumeFeature = useCallback(
    (featureKey: string, amount = 1): EntitlementEvaluation => {
      const evaluation = checkAccess(featureKey, amount);
      if (!evaluation.allowed) {
        setLimitModalState(evaluation);
        return evaluation;
      }
      const periodType = getAccessPeriodType(evaluation.accessType);
      if (periodType && user?.uid) {
        incrementLocalUsage(user.uid, featureKey, periodType, amount);
        setUsageRecords(getUserUsageRecords(user.uid));
      }
      return evaluation;
    },
    [checkAccess, user?.uid]
  );

  return (
    <SubscriptionContext.Provider
      value={{
        loading,
        catalogSource: catalog.source,
        plans: catalog.plans,
        durations: catalog.durations,
        features: catalog.features,
        entitlements: catalog.entitlements,
        coupons: catalog.coupons,
        pageSettings: catalog.pageSettings,
        subscription,
        currentPlan,
        subscriptionStatus: lifecycle.status,
        daysRemaining: lifecycle.daysRemaining,
        overrides,
        usageRecords,
        refreshCatalog,
        checkAccess,
        consumeFeature,
        limitModalState,
        openLimitModal: setLimitModalState,
        closeLimitModal: () => setLimitModalState(null),
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within a SubscriptionProvider');
  return ctx;
};
