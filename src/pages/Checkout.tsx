import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';
import { useStudent } from '@/contexts/StudentContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import {
  calculateSubscriptionPrice,
  createRazorpayOrderViaServer,
  loadRazorpayCheckoutScript,
  verifyRazorpayPaymentViaServer,
} from '@/lib/subscription';

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
}

const Checkout = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isLoggedIn, profile, user } = useStudent();
  const { plans, durations, coupons, pageSettings, refreshCatalog } = useSubscription();

  const activePlans = useMemo(
    () => plans.filter((p) => p.isActive && !p.isArchived && !p.isFreeTier),
    [plans]
  );
  const activeDurations = useMemo(
    () => durations.filter((d) => d.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    [durations]
  );

  const requestedPlanId = params.get('plan') || 'pro';
  const requestedDurationId = params.get('duration') || '';
  const requestedMonths = Number(params.get('months') || 0);

  const [durationId, setDurationId] = useState<string>(() => {
    if (requestedDurationId && activeDurations.some((d) => d.id === requestedDurationId)) {
      return requestedDurationId;
    }
    if (requestedMonths > 0) {
      const match = activeDurations.find((d) => d.months === requestedMonths);
      if (match) return match.id;
    }
    return activeDurations[0]?.id || 'dur_1m';
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [processing, setProcessing] = useState(false);
  const [gatewayBlocker, setGatewayBlocker] = useState<string | null>(null);

  const plan = activePlans.find((p) => p.id === requestedPlanId);
  const duration = activeDurations.find((d) => d.id === durationId) || activeDurations[0];

  const price = useMemo(
    () =>
      plan && duration
        ? calculateSubscriptionPrice({
            plan,
            duration,
            couponCode: appliedCoupon || undefined,
            coupons,
            includeGst: true,
          })
        : null,
    [appliedCoupon, coupons, duration, plan]
  );

  useEffect(() => {
    if (!plan && activePlans.length > 0) {
      navigate('/pricing');
    }
  }, [activePlans.length, navigate, plan]);

  if (!plan || !duration || !price) return null;

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const check = calculateSubscriptionPrice({
      plan,
      duration,
      couponCode: code,
      coupons,
      includeGst: true,
    });
    if (check.couponValid && check.couponDiscount > 0) {
      setAppliedCoupon(code);
      toast({ title: 'Coupon applied!', description: check.couponMessage });
    } else {
      setAppliedCoupon('');
      toast({
        title: 'Coupon invalid',
        description: check.couponMessage || 'This coupon cannot be applied.',
        variant: 'destructive',
      });
    }
  };

  const handlePay = async () => {
    setGatewayBlocker(null);
    if (!isLoggedIn || !profile || !user) {
      toast({
        title: 'Please sign in first',
        description: 'You need a student account before completing checkout.',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(true);

    // 1. Create authoritative order on the server (validates price & coupon server-side)
    const idempotencyKey = `idk_${user.uid}_${plan.id}_${duration.id}_${appliedCoupon || 'none'}_${Date.now()}`;
    const orderRes = await createRazorpayOrderViaServer({
      userId: user.uid,
      userEmail: profile.email,
      userName: profile.displayName,
      planId: plan.id,
      durationId: duration.id,
      couponCode: appliedCoupon || undefined,
      idempotencyKey,
    });

    if (!orderRes.ok || !orderRes.razorpayOrderId || !orderRes.orderId || !orderRes.keyId) {
      setGatewayBlocker(
        orderRes.error ||
          'Server-side payment gateway is not configured yet. No payment was attempted.'
      );
      setProcessing(false);
      return;
    }

    // 2. Load Razorpay Checkout SDK
    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded) {
      toast({ title: 'Failed to load Razorpay SDK', variant: 'destructive' });
      setProcessing(false);
      return;
    }

    // 3. Open Razorpay Checkout using server-generated order_id
    const win = window as unknown as { Razorpay?: new (opts: unknown) => RazorpayInstance };
    if (!win.Razorpay) {
      toast({ title: 'Razorpay SDK unavailable', variant: 'destructive' });
      setProcessing(false);
      return;
    }

    try {
      const rzp = new win.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || 'INR',
        order_id: orderRes.razorpayOrderId,
        name: pageSettings.paymentPublicConfig.merchantName || 'Typing Master',
        description: `${plan.name} Plan • ${duration.label}`,
        image: pageSettings.paymentPublicConfig.merchantLogo || '/favicon.png',
        prefill: {
          name: profile.displayName,
          email: profile.email,
        },
        theme: { color: pageSettings.paymentPublicConfig.themeColor || '#7c3aed' },
        handler: async (resp: RazorpayCheckoutResponse) => {
          // 4. Verify signature strictly on the server before activating
          const verify = await verifyRazorpayPaymentViaServer({
            orderId: orderRes.orderId!,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
          });

          if (!verify.ok || !verify.verified) {
            toast({
              title: 'Verification failed',
              description: verify.error || 'Payment could not be verified. Plan not activated.',
              variant: 'destructive',
            });
            setProcessing(false);
            return;
          }

          await refreshCatalog();
          toast({
            title: 'Payment verified & subscription activated',
            description: `${plan.name} is now active${verify.invoiceNumber ? ` · Invoice ${verify.invoiceNumber}` : ''}.`,
          });
          navigate('/subscription?success=1');
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            toast({ title: 'Payment cancelled' });
          },
        },
      });

      rzp.on('payment.failed', (resp) => {
        toast({
          title: 'Payment failed',
          description: resp.error?.description || 'Please try again.',
          variant: 'destructive',
        });
        setProcessing(false);
      });

      rzp.open();
    } catch (e) {
      toast({
        title: 'Checkout error',
        description: e instanceof Error ? e.message : 'Unable to start checkout',
        variant: 'destructive',
      });
      setProcessing(false);
    }
  };

  return (
    <>
      <SEO
        title={`Checkout — ${plan.name} Plan`}
        description="Secure server-verified checkout for Typing Master subscriptions."
      />
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <main className="container mx-auto max-w-6xl flex-1 px-4 py-8">
          <Button variant="ghost" size="sm" onClick={() => navigate('/pricing')} className="mb-4">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to Plans
          </Button>

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Left */}
            <div className="space-y-4 lg:col-span-3">
              <Card className="border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    Secure Checkout
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className={`rounded-xl bg-gradient-to-br ${plan.gradientClass} p-4 text-white`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs opacity-90">Selected Plan</p>
                        <p className="text-2xl font-bold">{plan.name}</p>
                        <p className="mt-0.5 text-xs opacity-85">{plan.tagline}</p>
                      </div>
                      <Badge className="border-white/30 bg-white/20 text-white">
                        ₹{price.effectiveMonthlyPrice}/mo
                      </Badge>
                    </div>
                  </div>

                  {/* Billing duration selector */}
                  <div>
                    <Label className="mb-2 block text-sm font-medium">Billing Duration</Label>
                    <Tabs value={duration.id} onValueChange={setDurationId}>
                      <TabsList className="grid w-full grid-cols-2 gap-1 sm:grid-cols-4 h-auto">
                        {activeDurations.map((d) => (
                          <TabsTrigger key={d.id} value={d.id} className="text-xs sm:text-sm">
                            {d.label}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      Validity: {price.validityDays} days (until{' '}
                      {new Date(price.validityExpiresAt).toLocaleDateString()})
                    </p>
                  </div>

                  {/* Account */}
                  {isLoggedIn && profile ? (
                    <div className="rounded-lg bg-muted/50 p-3 text-sm">
                      <p className="text-xs text-muted-foreground">Billing Account</p>
                      <p className="font-semibold text-foreground">{profile.displayName}</p>
                      <p className="text-xs text-muted-foreground">
                        {profile.email} · {profile.studentId}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg border-2 border-dashed border-amber-500/40 bg-amber-500/5 p-4 text-sm">
                      <p className="font-semibold text-foreground">Sign in required</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Please sign in using the Student Login button in the header to complete your purchase.
                      </p>
                    </div>
                  )}

                  {/* Coupon */}
                  <div>
                    <Label className="mb-2 flex items-center gap-1.5 text-sm">
                      <Tag className="h-3.5 w-3.5" /> Coupon Code
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="WELCOME20"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        disabled={Boolean(appliedCoupon)}
                      />
                      {appliedCoupon ? (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setAppliedCoupon('');
                            setCouponInput('');
                          }}
                        >
                          Remove
                        </Button>
                      ) : (
                        <Button variant="outline" onClick={applyCoupon}>
                          Apply
                        </Button>
                      )}
                    </div>
                    {appliedCoupon && price.couponValid && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {appliedCoupon} applied — saved ₹{price.couponDiscount}
                      </p>
                    )}
                  </div>

                  {gatewayBlocker && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="font-semibold">Live payment server not active yet</p>
                        <p className="mt-0.5 opacity-90">{gatewayBlocker}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: Shield, title: 'Razorpay Secure' },
                  { icon: Lock, title: 'Server Verified' },
                  { icon: ShieldCheck, title: 'No Client Secrets' },
                ].map((item, i) => (
                  <div key={i} className="rounded-lg border border-border p-3 text-center">
                    <item.icon className="mx-auto mb-1 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <p className="text-xs text-muted-foreground">{item.title}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-2">
              <Card className="sticky top-20 border-border">
                <CardHeader>
                  <CardTitle className="text-base">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {plan.name} × {duration.label}
                    </span>
                    <span className="text-foreground">₹{price.sellingMonthlyTotal}</span>
                  </div>
                  {price.durationDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Duration discount ({price.durationDiscountPercent}%)</span>
                      <span>−₹{price.durationDiscount}</span>
                    </div>
                  )}
                  {price.couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Coupon ({appliedCoupon})</span>
                      <span>−₹{price.couponDiscount}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">₹{price.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GST ({price.gstRatePercent}%)</span>
                    <span className="text-foreground">₹{price.gstAmount}</span>
                  </div>
                  <Separator />
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-foreground">Total Payable</span>
                    <span className="text-2xl font-extrabold text-foreground">
                      ₹{price.totalPayable}
                    </span>
                  </div>
                  {price.totalSavings > 0 && (
                    <p className="text-right text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      You save ₹{price.totalSavings} compared to original monthly price
                    </p>
                  )}

                  <Button
                    size="lg"
                    className="mt-2 w-full bg-violet-600 font-semibold text-white hover:bg-violet-700"
                    onClick={handlePay}
                    disabled={processing || !isLoggedIn}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    {processing ? 'Contacting Payment Server…' : `Pay ₹${price.totalPayable} Securely`}
                  </Button>

                  <p className="text-center text-[10px] text-muted-foreground">
                    Prices, coupons, and signatures are verified on the server before activation.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Checkout;
