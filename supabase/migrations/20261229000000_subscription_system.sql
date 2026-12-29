-- =============================================================================
-- Typing Master Advanced Pricing & Subscription Management System
-- =============================================================================

-- 1. Subscription Plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'rocket',
  accent_color text NOT NULL DEFAULT '#3b82f6',
  gradient_class text NOT NULL DEFAULT 'from-blue-500 to-cyan-500',
  badge_text text,
  original_price_monthly integer NOT NULL DEFAULT 0 CHECK (original_price_monthly >= 0),
  selling_price_monthly integer NOT NULL DEFAULT 0 CHECK (selling_price_monthly >= 0),
  currency text NOT NULL DEFAULT 'INR',
  display_order integer NOT NULL DEFAULT 0,
  is_recommended boolean NOT NULL DEFAULT false,
  is_visible boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  is_archived boolean NOT NULL DEFAULT false,
  is_free_tier boolean NOT NULL DEFAULT false,
  current_version integer NOT NULL DEFAULT 1,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Immutable Plan Versions (preserves purchased terms for existing subscribers)
CREATE TABLE IF NOT EXISTS public.plan_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  version_number integer NOT NULL,
  snapshot jsonb NOT NULL,
  entitlements_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, version_number)
);

-- 3. Billing Durations
CREATE TABLE IF NOT EXISTS public.billing_durations (
  id text PRIMARY KEY,
  label text NOT NULL,
  months integer NOT NULL UNIQUE CHECK (months > 0),
  discount_percent numeric(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  badge_text text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Centralized Feature Registry
CREATE TABLE IF NOT EXISTS public.feature_registry (
  feature_key text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'General',
  unit_label text,
  comparison_visible boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Plan Entitlements (Single source of truth for Cards, Comparison Table & Access Engine)
CREATE TABLE IF NOT EXISTS public.plan_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE CASCADE,
  feature_key text NOT NULL REFERENCES public.feature_registry(feature_key) ON DELETE CASCADE,
  access_type text NOT NULL CHECK (
    access_type IN (
      'disabled',
      'enabled',
      'unlimited',
      'daily_limit',
      'weekly_limit',
      'monthly_limit',
      'per_subscription_limit',
      'duration_limit'
    )
  ),
  limit_value integer,
  display_value text,
  show_on_card boolean NOT NULL DEFAULT true,
  card_label text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, feature_key)
);

-- 6. User Subscriptions
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  user_email text NOT NULL DEFAULT '',
  user_name text NOT NULL DEFAULT '',
  plan_id text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  plan_version integer NOT NULL DEFAULT 1,
  billing_duration_id text REFERENCES public.billing_durations(id),
  duration_months integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'free' CHECK (
    status IN ('free', 'pending', 'active', 'expired', 'cancelled', 'revoked', 'refunded')
  ),
  start_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  grace_until timestamptz,
  auto_renew boolean NOT NULL DEFAULT false,
  amount_paid integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'INR',
  last_order_id text,
  last_payment_id text,
  granted_by text,
  is_complimentary boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_status
  ON public.user_subscriptions(user_id, status, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_plan
  ON public.user_subscriptions(plan_id);

-- 7. Per-User Entitlement Overrides
CREATE TABLE IF NOT EXISTS public.user_entitlement_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  feature_key text NOT NULL REFERENCES public.feature_registry(feature_key) ON DELETE CASCADE,
  access_type text NOT NULL CHECK (
    access_type IN (
      'disabled',
      'enabled',
      'unlimited',
      'daily_limit',
      'weekly_limit',
      'monthly_limit',
      'per_subscription_limit',
      'duration_limit'
    )
  ),
  limit_value integer,
  reason text,
  expires_at timestamptz,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, feature_key)
);

-- 8. Server-Authoritative Feature Usage Counters
CREATE TABLE IF NOT EXISTS public.feature_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  feature_key text NOT NULL REFERENCES public.feature_registry(feature_key) ON DELETE CASCADE,
  period_type text NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'per_subscription', 'duration')),
  period_key text NOT NULL,
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  reset_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, feature_key, period_type, period_key)
);

CREATE INDEX IF NOT EXISTS idx_feature_usage_lookup
  ON public.feature_usage(user_id, feature_key, period_type, period_key);

-- 9. Coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  max_discount integer,
  min_purchase_amount integer NOT NULL DEFAULT 0,
  applicable_plan_ids text[] NOT NULL DEFAULT '{}'::text[],
  applicable_duration_ids text[] NOT NULL DEFAULT '{}'::text[],
  starts_at timestamptz,
  expires_at timestamptz,
  max_total_redemptions integer,
  max_per_user_redemptions integer NOT NULL DEFAULT 1,
  current_redemptions integer NOT NULL DEFAULT 0,
  first_purchase_only boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Coupon Redemptions
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  user_id text NOT NULL,
  order_id text NOT NULL,
  discount_amount integer NOT NULL DEFAULT 0,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (coupon_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user
  ON public.coupon_redemptions(coupon_id, user_id);

-- 11. Payment Orders (Server-created)
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  user_email text NOT NULL DEFAULT '',
  user_name text NOT NULL DEFAULT '',
  plan_id text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  plan_version integer NOT NULL DEFAULT 1,
  billing_duration_id text REFERENCES public.billing_durations(id),
  duration_months integer NOT NULL,
  coupon_code text,
  original_amount integer NOT NULL,
  duration_discount integer NOT NULL DEFAULT 0,
  coupon_discount integer NOT NULL DEFAULT 0,
  subtotal integer NOT NULL,
  gst_amount integer NOT NULL DEFAULT 0,
  total_amount integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  razorpay_order_id text UNIQUE,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'attempted', 'paid', 'failed', 'expired', 'refunded')),
  idempotency_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_user
  ON public.payment_orders(user_id, created_at DESC);

-- 12. Payment Transactions
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL REFERENCES public.payment_orders(id) ON DELETE RESTRICT,
  user_id text NOT NULL,
  razorpay_order_id text,
  razorpay_payment_id text UNIQUE,
  razorpay_signature text,
  amount integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL CHECK (status IN ('pending', 'verified', 'failed', 'refunded')),
  payment_method text,
  failure_reason text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Payment Webhook Events (Idempotency guard)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL UNIQUE,
  event_type text NOT NULL,
  signature_valid boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL,
  processed boolean NOT NULL DEFAULT false,
  processed_at timestamptz,
  error_message text,
  received_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Invoices / Receipts
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  order_id text NOT NULL UNIQUE REFERENCES public.payment_orders(id) ON DELETE RESTRICT,
  user_id text NOT NULL,
  plan_name text NOT NULL,
  duration_months integer NOT NULL,
  subtotal integer NOT NULL,
  discount_total integer NOT NULL DEFAULT 0,
  gst_amount integer NOT NULL DEFAULT 0,
  total_amount integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  issued_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Subscription Audit Logs
CREATE TABLE IF NOT EXISTS public.subscription_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id text NOT NULL,
  actor_email text,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscription_audit_logs_target
  ON public.subscription_audit_logs(target_type, target_id, created_at DESC);

-- 16. Pricing Page Settings (Draft & Published workflow)
CREATE TABLE IF NOT EXISTS public.pricing_page_settings (
  id text PRIMARY KEY,
  is_published boolean NOT NULL DEFAULT false,
  hero jsonb NOT NULL DEFAULT '{}'::jsonb,
  offers jsonb NOT NULL DEFAULT '[]'::jsonb,
  why_upgrade jsonb NOT NULL DEFAULT '[]'::jsonb,
  faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  trust_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  final_cta jsonb NOT NULL DEFAULT '{}'::jsonb,
  payment_public_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- =============================================================================
-- Atomic Feature Usage RPC (Prevents race conditions & clock spoofing)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.consume_feature_usage(
  p_user_id text,
  p_feature_key text,
  p_period_type text,
  p_limit integer,
  p_amount integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_period_key text;
  v_reset_at timestamptz;
  v_current integer;
BEGIN
  IF p_period_type = 'daily' THEN
    v_period_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
    v_reset_at := date_trunc('day', v_now AT TIME ZONE 'UTC') + interval '1 day';
  ELSIF p_period_type = 'weekly' THEN
    v_period_key := to_char(v_now AT TIME ZONE 'UTC', 'IYYY-IW');
    v_reset_at := date_trunc('week', v_now AT TIME ZONE 'UTC') + interval '1 week';
  ELSIF p_period_type = 'monthly' THEN
    v_period_key := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM');
    v_reset_at := date_trunc('month', v_now AT TIME ZONE 'UTC') + interval '1 month';
  ELSE
    v_period_key := 'active';
    v_reset_at := NULL;
  END IF;

  INSERT INTO public.feature_usage (user_id, feature_key, period_type, period_key, used_count, reset_at, updated_at)
  VALUES (p_user_id, p_feature_key, p_period_type, v_period_key, 0, v_reset_at, v_now)
  ON CONFLICT (user_id, feature_key, period_type, period_key) DO NOTHING;

  SELECT used_count INTO v_current
  FROM public.feature_usage
  WHERE user_id = p_user_id
    AND feature_key = p_feature_key
    AND period_type = p_period_type
    AND period_key = v_period_key
  FOR UPDATE;

  IF p_limit IS NOT NULL AND p_limit >= 0 AND (v_current + p_amount) > p_limit THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'used', v_current,
      'limit', p_limit,
      'remaining', GREATEST(0, p_limit - v_current),
      'reset_at', v_reset_at
    );
  END IF;

  UPDATE public.feature_usage
  SET used_count = used_count + p_amount,
      updated_at = v_now
  WHERE user_id = p_user_id
    AND feature_key = p_feature_key
    AND period_type = p_period_type
    AND period_key = v_period_key
  RETURNING used_count INTO v_current;

  RETURN jsonb_build_object(
    'allowed', true,
    'used', v_current,
    'limit', p_limit,
    'remaining', CASE WHEN p_limit IS NULL OR p_limit < 0 THEN NULL ELSE GREATEST(0, p_limit - v_current) END,
    'reset_at', v_reset_at
  );
END;
$$;

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_durations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlement_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_page_settings ENABLE ROW LEVEL SECURITY;

-- Public catalog read-only policies (mutations require service_role via Edge Functions)
CREATE POLICY "Public can read active visible plans"
  ON public.subscription_plans FOR SELECT
  USING (is_active = true AND is_archived = false AND is_visible = true);

CREATE POLICY "Public can read active billing durations"
  ON public.billing_durations FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can read active features"
  ON public.feature_registry FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can read plan entitlements"
  ON public.plan_entitlements FOR SELECT
  USING (true);

CREATE POLICY "Public can read published pricing page settings"
  ON public.pricing_page_settings FOR SELECT
  USING (is_published = true);

-- Grants: catalog SELECT only for anon/authenticated; full access for service_role
GRANT SELECT ON public.subscription_plans, public.billing_durations, public.feature_registry,
                public.plan_entitlements, public.pricing_page_settings TO anon, authenticated;

GRANT ALL ON public.subscription_plans, public.plan_versions, public.billing_durations,
             public.feature_registry, public.plan_entitlements, public.user_subscriptions,
             public.user_entitlement_overrides, public.feature_usage, public.coupons,
             public.coupon_redemptions, public.payment_orders, public.payment_transactions,
             public.payment_webhook_events, public.invoices, public.subscription_audit_logs,
             public.pricing_page_settings TO service_role;

-- =============================================================================
-- Seed Default Catalog Data (Idempotent)
-- =============================================================================
INSERT INTO public.subscription_plans (
  id, slug, name, tagline, description, icon, accent_color, gradient_class, badge_text,
  original_price_monthly, selling_price_monthly, display_order, is_recommended, is_visible, is_active, is_free_tier
) VALUES
  ('free', 'free', 'Free', 'Explore Typing Master essentials', 'Free forever typing essentials', 'keyboard', '#64748b', 'from-slate-500 to-slate-600', NULL, 0, 0, 0, false, false, true, true),
  ('basic', 'basic', 'Basic', 'Start your typing journey', 'Essential practice and beginner lessons for everyday learners.', 'rocket', '#2563eb', 'from-blue-500 to-cyan-500', NULL, 99, 49, 1, false, true, true, false),
  ('pro', 'pro', 'Pro', 'Most popular for serious learners', 'Unlimited exams, all lessons, games, analytics, and PDF certificates.', 'crown', '#7c3aed', 'from-violet-600 to-purple-600', 'MOST POPULAR', 199, 99, 2, true, true, true, false),
  ('elite', 'elite', 'Elite', 'Govt exam ready · BSF · SSC · CPCT', 'Complete exam preparation with mock exams, QR certificates & AI coach.', 'gem', '#059669', 'from-emerald-500 to-teal-500', NULL, 299, 149, 3, false, true, true, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.billing_durations (id, label, months, discount_percent, badge_text, display_order, is_active) VALUES
  ('dur_1m', '1 Month', 1, 0, NULL, 1, true),
  ('dur_3m', '3 Months', 3, 8, 'Save 8%', 2, true),
  ('dur_6m', '6 Months', 6, 15, 'Save 15%', 3, true),
  ('dur_12m', '12 Months', 12, 25, 'Save 25%', 4, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.feature_registry (feature_key, name, description, category, unit_label, comparison_visible, display_order) VALUES
  ('typing.english', 'English Typing', 'Full English typing test and practice', 'Core Typing', NULL, true, 1),
  ('typing.hindi', 'Hindi Typing', 'Hindi typing practice and tests', 'Core Typing', NULL, true, 2),
  ('typing.layouts', 'Keyboard Layouts', 'InScript, Remington, Kruti Dev & QWERTY layouts', 'Core Typing', NULL, true, 3),
  ('lessons.beginner', 'Beginner Lessons', 'All 12 foundational touch typing lessons', 'Lessons', 'lessons', true, 4),
  ('lessons.advanced', 'Advanced Lessons', 'Complete lesson curriculum unlocked', 'Lessons', 'lessons', true, 5),
  ('practice.key_drills', 'Key Drills', 'Targeted key accuracy drills', 'Practice', NULL, true, 6),
  ('practice.word_drills', 'Word Drills', 'High-frequency word building drills', 'Practice', NULL, true, 7),
  ('practice.paragraphs', 'Paragraph Practice', 'Long-form paragraph typing practice', 'Practice', NULL, true, 8),
  ('practice.custom_text', 'Custom Text Practice', 'Paste or import custom practice passages', 'Practice', 'chars', true, 9),
  ('exam.advanced', 'Advanced Exam Mode', 'Timed exam simulation mode', 'Exams', 'attempts', true, 10),
  ('games.access', 'Typing Games', 'All interactive typing games', 'Games', 'games', true, 11),
  ('exam.cpct', 'CPCT Mock Exams', 'CPCT government exam mocks', 'Exams', NULL, true, 12),
  ('exam.ssc', 'SSC Mock Exams', 'SSC typing skill test mocks', 'Exams', NULL, true, 13),
  ('exam.bsf', 'BSF Mock Exams', 'BSF typing exam mocks', 'Exams', NULL, true, 14),
  ('ai.drills', 'Smart AI Drills', 'Personalized weak-key drill recommendations', 'AI', 'drills', true, 15),
  ('ai.coach', 'Personal AI Coach', 'AI typing coach tips and feedback', 'AI', 'requests', true, 16),
  ('analytics.advanced', 'Performance Analytics', 'Finger heatmap, error analysis & reports', 'Analytics', NULL, true, 17),
  ('certificates.download', 'PDF Certificates', 'Downloadable PDF typing certificates', 'Certificates', 'downloads', true, 18),
  ('certificates.qr', 'QR Verification', 'QR-verifiable certificate authenticity', 'Certificates', NULL, true, 19),
  ('competition.join', 'Sport Mode & Competitions', 'Live typing competitions and races', 'Community', 'entries', true, 20),
  ('leaderboard.priority', 'Priority Leaderboard', 'Highlighted ranking and leaderboard features', 'Community', NULL, true, 21),
  ('sync.cloud', 'Cloud Progress Sync', 'Cross-device progress synchronization', 'Account', NULL, true, 22),
  ('ads.free', 'Ad-Free Experience', 'Distraction-free interface without ads', 'Account', NULL, true, 23),
  ('support.level', 'Support Level', 'Customer support priority tier', 'Support', NULL, true, 24)
ON CONFLICT (feature_key) DO NOTHING;

INSERT INTO public.coupons (
  code, description, discount_type, discount_value, max_discount, min_purchase_amount,
  applicable_plan_ids, applicable_duration_ids, max_per_user_redemptions, is_active
) VALUES
  ('WELCOME20', 'Launch Offer — Extra 20% Off', 'percentage', 20, 200, 0, ARRAY['basic','pro','elite'], ARRAY['dur_1m','dur_3m','dur_6m','dur_12m'], 1, true),
  ('STUDENT50', 'Student Special — 50% Off (up to ₹75)', 'percentage', 50, 75, 0, ARRAY['basic','pro'], ARRAY['dur_1m','dur_3m','dur_6m','dur_12m'], 1, true),
  ('ELITE10', 'Elite Upgrade — 10% Off', 'percentage', 10, 300, 0, ARRAY['elite'], ARRAY['dur_1m','dur_3m','dur_6m','dur_12m'], 1, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.pricing_page_settings (id, is_published, hero, offers, why_upgrade, faqs, trust_items, final_cta)
VALUES (
  'published',
  true,
  '{
    "badge": "Learn · Practice · Excel",
    "heading": "Choose Your Typing Journey",
    "highlightWord": "Typing",
    "description": "Unlock premium features, improve your speed & accuracy, and prepare for govt. exams like CPCT, SSC, BSF.",
    "offerBadge": "Limited Launch Pricing",
    "pills": ["Free Practice", "Typing Games", "Exam Mode", "Certificates"]
  }'::jsonb,
  '[
    {
      "id": "launch-offer",
      "title": "Launch Offer — Up to 50% OFF",
      "description": "Use Code WELCOME20 for Extra 20% Off",
      "couponCode": "WELCOME20",
      "discountType": "percentage",
      "discountValue": 20,
      "badge": "Launch Offer",
      "active": true,
      "bannerColor": "from-violet-600 via-purple-600 to-indigo-600",
      "applicablePlanIds": ["basic", "pro", "elite"],
      "applicableDurationIds": ["dur_1m", "dur_3m", "dur_6m", "dur_12m"]
    }
  ]'::jsonb,
  '[
    {"icon": "zap", "title": "Faster Improvement", "description": "Boost your typing speed & accuracy with structured practice"},
    {"icon": "bar-chart", "title": "Detailed Analytics", "description": "Track WPM, accuracy, weak keys & progress trends"},
    {"icon": "gamepad", "title": "Typing Games", "description": "Make daily speed practice engaging & effective"},
    {"icon": "shield", "title": "Government Exam Ready", "description": "CPCT, SSC, BSF level passages and mock exams"},
    {"icon": "award", "title": "Verified Certificates", "description": "Download PDF certificates with QR verification"},
    {"icon": "headphones", "title": "Priority Support", "description": "Get faster help when you need assistance"}
  ]'::jsonb,
  '[
    {"q": "Can I upgrade my plan later?", "a": "Yes, you can upgrade to a higher plan anytime from the Pricing or My Subscription page."},
    {"q": "Will my typing progress be lost?", "a": "No. Your practice history, lessons completed, and analytics are always preserved even when plans change or expire."},
    {"q": "How do daily limits work?", "a": "Daily quotas reset automatically at 00:00 UTC based on server time. Paid plans expand or remove these limits."},
    {"q": "What happens when my plan expires?", "a": "Your account automatically returns to the Free tier after any configured grace period. Existing progress remains safe."},
    {"q": "Which payment methods are supported?", "a": "UPI, Credit/Debit Cards, Net Banking, and Wallets supported by Razorpay."},
    {"q": "Can I renew before expiry?", "a": "Yes. Renewing before expiry extends your subscription validity cleanly."},
    {"q": "How do I receive my certificate?", "a": "Eligible plans can download PDF certificates directly from test results and the dashboard."},
    {"q": "What is the refund policy?", "a": "Refund requests are handled per our Terms & Conditions and Refund Policy. Contact support with your order ID."}
  ]'::jsonb,
  '[
    {"icon": "shield-check", "title": "Secure Payment", "subtitle": "Server-verified Razorpay checkout"},
    {"icon": "zap", "title": "Instant Activation", "subtitle": "Activated on verified payment"},
    {"icon": "headphones", "title": "Support", "subtitle": "Email & priority assistance"}
  ]'::jsonb,
  '{
    "heading": "Ready to Improve Your Typing Skills?",
    "description": "Start structured practice, track real accuracy, and prepare confidently for your next exam.",
    "buttonText": "Get Started Now",
    "buttonTarget": "#plans"
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;
