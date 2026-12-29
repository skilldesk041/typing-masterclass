import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SEO from '@/components/SEO';
import { PricingPageView } from '@/components/subscription/PricingPageView';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useStudent } from '@/contexts/StudentContext';

const Pricing = () => {
  const navigate = useNavigate();
  const { isLoggedIn } = useStudent();
  const {
    plans,
    durations,
    features,
    entitlements,
    coupons,
    pageSettings,
    subscription,
    currentPlan,
  } = useSubscription();

  const handleSelectPlan = (planId: string, durationId: string, months: number) => {
    const query = `plan=${encodeURIComponent(planId)}&duration=${encodeURIComponent(durationId)}&months=${months}`;
    if (!isLoggedIn) {
      navigate(`/checkout?${query}&login=1`);
      return;
    }
    navigate(`/checkout?${query}`);
  };

  return (
    <>
      <SEO
        title="Pricing — Typing Master Premium Plans"
        description="Choose your typing journey with Basic, Pro, and Elite plans. Unlock advanced exam mode, AI drills, typing games, government exam mocks, and certificates."
      />
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <main className="container mx-auto flex-1 px-4 py-8">
          <PricingPageView
            plans={plans}
            durations={durations}
            features={features}
            entitlements={entitlements}
            coupons={coupons}
            settings={pageSettings}
            currentSubscription={subscription}
            currentPlanId={currentPlan.id}
            onSelectPlan={handleSelectPlan}
          />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Pricing;
