import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Crown,
  Download,
  Receipt,
  Sparkles,
  X,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';
import { useStudent } from '@/contexts/StudentContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import {
  formatEntitlementDisplay,
  getUserPaymentOrders,
  getAccessPeriodType,
  getCurrentPeriodKey,
} from '@/lib/subscription';
import { downloadInvoice, invoiceNumber } from '@/lib/invoiceGenerator';

const MySubscription = () => {
  const navigate = useNavigate();
  const { isLoggedIn, user, profile } = useStudent();
  const {
    currentPlan,
    subscription,
    subscriptionStatus,
    daysRemaining,
    features,
    entitlements,
    usageRecords,
  } = useSubscription();

  const orders = user?.uid ? getUserPaymentOrders(user.uid) : [];
  const planEntitlements = entitlements.filter((e) => e.planId === currentPlan.id);

  const limitedFeatures = planEntitlements.filter(
    (e) => getAccessPeriodType(e.accessType) !== null && (e.limitValue ?? 0) > 0
  );

  const statusColors: Record<string, string> = {
    active: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    free: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
    expired: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    cancelled: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
    revoked: 'bg-destructive/15 text-destructive',
    refunded: 'bg-destructive/15 text-destructive',
    pending: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  };

  return (
    <>
      <SEO
        title="My Subscription — Typing Master"
        description="View your active typing plan, usage quotas, expiry date, and payment receipts."
      />
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <main className="container mx-auto max-w-5xl flex-1 space-y-6 px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground sm:text-3xl">My Subscription</h1>
              <p className="text-sm text-muted-foreground">
                Manage your active plan, check daily quotas, and view payment history.
              </p>
            </div>
            <Button onClick={() => navigate('/pricing')} className="gap-1.5">
              <Sparkles className="h-4 w-4" /> Compare & Upgrade Plans
            </Button>
          </div>

          {!isLoggedIn && (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <p className="text-foreground">
                  Sign in with your student account to view subscription validity and usage quotas.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate('/pricing')}>
                  View Plans
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Current Plan Summary */}
          <Card className="overflow-hidden border-border">
            <div className={`bg-gradient-to-r ${currentPlan.gradientClass} p-6 text-white`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                    <Crown className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-extrabold">{currentPlan.name} Plan</h2>
                      <Badge className="border-0 bg-white/20 text-xs uppercase text-white">
                        {subscriptionStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-white/85">{currentPlan.tagline}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  {currentPlan.isFreeTier || subscriptionStatus === 'expired' ? (
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/pricing')}
                      className="font-semibold"
                    >
                      Upgrade Plan <ArrowRight className="ml-1.5 h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/checkout?plan=${currentPlan.id}`)}
                      className="font-semibold"
                    >
                      Renew Plan
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <CardContent className="grid gap-4 p-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <Badge className={`mt-1 border-0 uppercase ${statusColors[subscriptionStatus] || ''}`}>
                  {subscriptionStatus}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Start / Expiry Date</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {subscription?.startAt
                    ? new Date(subscription.startAt).toLocaleDateString()
                    : '—'}{' '}
                  →{' '}
                  {subscription?.expiresAt
                    ? new Date(subscription.expiresAt).toLocaleDateString()
                    : 'No expiry'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Remaining Validity</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  {subscriptionStatus === 'active' && subscription?.expiresAt
                    ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`
                    : subscriptionStatus === 'expired'
                    ? 'Expired — returned to Free tier'
                    : 'Free forever'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Usage Quotas */}
          {limitedFeatures.length > 0 && (
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-base">Usage & Quotas</CardTitle>
                <CardDescription>
                  Track your current daily, weekly, and monthly limits. Existing progress is always preserved.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {limitedFeatures.map((ent) => {
                  const feature = features.find((f) => f.featureKey === ent.featureKey);
                  const periodType = getAccessPeriodType(ent.accessType)!;
                  const { periodKey, resetAt } = getCurrentPeriodKey(periodType);
                  const rec = usageRecords.find(
                    (r) =>
                      r.featureKey === ent.featureKey &&
                      r.periodType === periodType &&
                      r.periodKey === periodKey
                  );
                  const used = rec?.usedCount ?? 0;
                  const limit = ent.limitValue ?? 0;
                  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

                  return (
                    <div key={ent.featureKey} className="space-y-2 rounded-lg border border-border p-3.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-foreground">
                          {feature?.name || ent.featureKey}
                        </span>
                        <span className="text-xs font-medium text-muted-foreground">
                          {used} / {limit}
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                      <p className="text-[11px] text-muted-foreground">
                        Remaining: {Math.max(0, limit - used)}
                        {resetAt ? ` · Resets ${new Date(resetAt).toLocaleString()}` : ''}
                      </p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Included Features */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-base">Plan Entitlements</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {features
                .filter((f) => f.isActive)
                .map((f) => {
                  const ent = planEntitlements.find((e) => e.featureKey === f.featureKey);
                  const formatted = formatEntitlementDisplay(ent, f);
                  const enabled = ent && ent.accessType !== 'disabled';
                  return (
                    <div
                      key={f.featureKey}
                      className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-sm"
                    >
                      <span className="flex items-center gap-2 text-foreground">
                        {enabled ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <X className="h-4 w-4 text-muted-foreground/40" />
                        )}
                        {f.name}
                      </span>
                      <span className="text-xs text-muted-foreground">{formatted.label}</span>
                    </div>
                  );
                })}
            </CardContent>
          </Card>

          {/* Payment History */}
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4" /> Payment History & Receipts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No verified payment orders recorded for this account yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {o.planName} · {o.durationMonths} mo
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(o.createdAt).toLocaleString()} · Order {o.id}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-bold text-foreground">₹{o.totalAmount}</p>
                          <Badge variant={o.status === 'paid' ? 'default' : 'secondary'} className="text-[10px]">
                            {o.status.toUpperCase()}
                          </Badge>
                        </div>
                        {o.status === 'paid' && profile && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadInvoice({
                                id: o.id,
                                uid: o.userId,
                                studentId: profile.studentId,
                                email: o.userEmail,
                                displayName: o.userName,
                                planId: o.planId as 'free' | 'basic' | 'pro' | 'elite',
                                planName: o.planName,
                                amount: o.totalAmount,
                                originalAmount: o.originalAmount,
                                discount: o.durationDiscount + o.couponDiscount,
                                couponCode: o.couponCode,
                                paymentId: o.razorpayPaymentId,
                                orderId: o.razorpayOrderId,
                                status: 'success',
                                createdAt: new Date(o.createdAt).getTime(),
                                durationMonths: o.durationMonths,
                                expiryAt: new Date(o.createdAt).getTime() + o.durationMonths * 30 * 86400000,
                                mode: 'razorpay',
                              })
                            }
                            title={`Download ${invoiceNumber({ id: o.id, createdAt: new Date(o.createdAt).getTime() } as never)}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default MySubscription;
