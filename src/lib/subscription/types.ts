export type SubscriptionStatus =
  | 'free'
  | 'pending'
  | 'active'
  | 'expired'
  | 'cancelled'
  | 'revoked'
  | 'refunded';

export type AccessType =
  | 'disabled'
  | 'enabled'
  | 'unlimited'
  | 'daily_limit'
  | 'weekly_limit'
  | 'monthly_limit'
  | 'per_subscription_limit'
  | 'duration_limit';

export type DiscountType = 'percentage' | 'fixed';

export interface SubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  accentColor: string;
  gradientClass: string;
  badgeText?: string;
  originalPriceMonthly: number;
  sellingPriceMonthly: number;
  currency: string;
  displayOrder: number;
  isRecommended: boolean;
  isVisible: boolean;
  isActive: boolean;
  isArchived: boolean;
  isFreeTier: boolean;
  currentVersion: number;
}

export interface PlanVersion {
  id: string;
  planId: string;
  versionNumber: number;
  snapshot: SubscriptionPlan;
  entitlementsSnapshot: PlanEntitlement[];
  createdBy?: string;
  createdAt: string;
}

export interface BillingDuration {
  id: string;
  label: string;
  months: number;
  discountPercent: number;
  badgeText?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface FeatureDefinition {
  featureKey: string;
  name: string;
  description: string;
  category: string;
  unitLabel?: string;
  comparisonVisible: boolean;
  displayOrder: number;
  isActive: boolean;
}

export interface PlanEntitlement {
  planId: string;
  featureKey: string;
  accessType: AccessType;
  limitValue?: number | null;
  displayValue?: string;
  showOnCard: boolean;
  cardLabel?: string;
  displayOrder: number;
}

export interface UserSubscription {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  planVersion: number;
  billingDurationId?: string;
  durationMonths: number;
  status: SubscriptionStatus;
  startAt: string;
  expiresAt?: string | null;
  graceUntil?: string | null;
  autoRenew: boolean;
  amountPaid: number;
  currency: string;
  lastOrderId?: string;
  lastPaymentId?: string;
  grantedBy?: string;
  isComplimentary: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserEntitlementOverride {
  id: string;
  userId: string;
  featureKey: string;
  accessType: AccessType;
  limitValue?: number | null;
  reason?: string;
  expiresAt?: string | null;
  createdBy?: string;
  createdAt: string;
}

export interface FeatureUsageRecord {
  userId: string;
  featureKey: string;
  periodType: 'daily' | 'weekly' | 'monthly' | 'per_subscription' | 'duration';
  periodKey: string;
  usedCount: number;
  resetAt?: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minPurchaseAmount: number;
  applicablePlanIds: string[];
  applicableDurationIds: string[];
  startsAt?: string | null;
  expiresAt?: string | null;
  maxTotalRedemptions?: number | null;
  maxPerUserRedemptions: number;
  currentRedemptions: number;
  firstPurchaseOnly: boolean;
  isActive: boolean;
}

export interface CouponRedemption {
  id: string;
  couponId: string;
  couponCode: string;
  userId: string;
  orderId: string;
  discountAmount: number;
  redeemedAt: string;
}

export interface PromotionalOffer {
  id: string;
  title: string;
  description: string;
  couponCode?: string;
  discountType?: DiscountType;
  discountValue?: number;
  badge: string;
  active: boolean;
  bannerColor: string;
  startsAt?: string | null;
  expiresAt?: string | null;
  applicablePlanIds: string[];
  applicableDurationIds: string[];
}

export interface PricingHeroSettings {
  badge: string;
  heading: string;
  highlightWord: string;
  description: string;
  offerBadge: string;
  pills: string[];
}

export interface WhyUpgradeItem {
  icon: string;
  title: string;
  description: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface TrustItem {
  icon: string;
  title: string;
  subtitle: string;
}

export interface FinalCtaSettings {
  heading: string;
  description: string;
  buttonText: string;
  buttonTarget: string;
}

export interface PaymentPublicConfig {
  keyId: string;
  merchantName: string;
  merchantLogo?: string;
  themeColor: string;
  testMode: boolean;
  enabled: boolean;
  webhookUrl?: string;
}

export interface PricingPageSettings {
  id: 'published' | 'draft';
  isPublished: boolean;
  hero: PricingHeroSettings;
  offers: PromotionalOffer[];
  whyUpgrade: WhyUpgradeItem[];
  faqs: FaqItem[];
  trustItems: TrustItem[];
  finalCta: FinalCtaSettings;
  paymentPublicConfig: PaymentPublicConfig;
  updatedAt: string;
}

export interface PaymentOrderRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  planName: string;
  planVersion: number;
  durationId?: string;
  durationMonths: number;
  couponCode?: string;
  originalAmount: number;
  durationDiscount: number;
  couponDiscount: number;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  currency: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: 'created' | 'attempted' | 'paid' | 'failed' | 'expired' | 'refunded';
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionAuditLog {
  id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  beforeState?: unknown;
  afterState?: unknown;
  reason?: string;
  createdAt: string;
}

export interface CalculatedPrice {
  originalMonthlyTotal: number;
  sellingMonthlyTotal: number;
  durationDiscount: number;
  durationDiscountPercent: number;
  afterDurationTotal: number;
  couponDiscount: number;
  couponValid: boolean;
  couponMessage?: string;
  subtotal: number;
  gstAmount: number;
  gstRatePercent: number;
  totalPayable: number;
  effectiveMonthlyPrice: number;
  totalSavings: number;
  validityDays: number;
  validityExpiresAt: string;
}

export interface EntitlementEvaluation {
  allowed: boolean;
  featureKey: string;
  featureName: string;
  accessType: AccessType;
  planId: string;
  planName: string;
  subscriptionStatus: SubscriptionStatus;
  limit: number | null;
  used: number;
  remaining: number | null;
  resetAt: string | null;
  isOverride: boolean;
  reason: 'ok' | 'unauthenticated' | 'disabled' | 'limit_reached' | 'expired';
}

export interface SubscriptionCatalog {
  plans: SubscriptionPlan[];
  durations: BillingDuration[];
  features: FeatureDefinition[];
  entitlements: PlanEntitlement[];
  coupons: Coupon[];
  pageSettings: PricingPageSettings;
  source: 'supabase' | 'local_fallback';
}
