import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Check, Clock3, CreditCard, LockKeyhole, Tag, WalletCards } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ExploreLayout from "../../components/layout/Explore/Layout";
import { subscriptionApi } from "../../services/subscription";

const money = (value) =>
  `\u20b9${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

const remainingLabel = (seconds = 0) => {
  const hours = Math.ceil(seconds / 3600);
  const days = Math.floor(hours / 24);
  const leftoverHours = hours % 24;
  if (days) return `${days} day${days === 1 ? "" : "s"}${leftoverHours ? ` and ${leftoverHours} hour${leftoverHours === 1 ? "" : "s"}` : ""}`;
  return `${Math.max(1, hours)} hour${hours === 1 ? "" : "s"}`;
};

export default function SubscriptionCheckout() {
  const [params] = useSearchParams();
  const requestedPlan = params.get("plan");
  const [plans, setPlans] = useState([]);
  const [eligibility, setEligibility] = useState(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(true);
  const [planCode, setPlanCode] = useState(requestedPlan || "");
  const [method, setMethod] = useState("WALLET");
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cancelled] = useState(params.get("cancelled") === "1");

  useEffect(() => {
    let mounted = true;
    subscriptionApi.plans()
      .then(({ data }) => {
        const available = (data.plans || []).filter((plan) => ["vip", "premium"].includes(plan.code));
        if (mounted) {
          setPlans(available);
          setPlanCode(available.some((plan) => plan.code === requestedPlan) ? requestedPlan : available[0]?.code || "");
        }
      })
      .catch(() => mounted && setError("Unable to load subscription plans."))
      .finally(() => mounted && setLoading(false));
    subscriptionApi.eligibility()
      .then(({ data }) => mounted && setEligibility(data))
      .catch(() => mounted && setEligibility({ eligible: false, code: "subscription_status_unavailable" }))
      .finally(() => mounted && setEligibilityLoading(false));
    return () => { mounted = false; };
  }, [requestedPlan]);

  useEffect(() => {
    if (!planCode || eligibilityLoading || eligibility?.eligible === false) return;
    subscriptionApi
      .quote({ plan: planCode, payment_method: method })
      .then(({ data }) => {
        setQuote(data);
        setError("");
      })
      .catch((requestError) => {
        const response = requestError.response?.data;
        if (response?.code === "subscription_restricted" || response?.code === "subscription_payment_pending") {
          setEligibility({ eligible: false, ...response });
          setError("");
        } else setError("Unable to calculate subscription pricing.");
      });
  }, [planCode, method, eligibilityLoading, eligibility?.eligible]);

  const handlePurchaseError = (requestError, fallback) => {
    const response = requestError.response?.data;
    if (response?.code === "subscription_restricted" || response?.code === "subscription_payment_pending") {
      setEligibility({ eligible: false, ...response });
      setError("");
      return;
    }
    setError(response?.detail || fallback);
  };

  const selected = useMemo(
    () => plans.find((plan) => plan.code === planCode),
    [plans, planCode]
  );

  const payWallet = async () => {
    setPaying(true);
    setError("");
    setMessage("");
    try {
      const { data } = await subscriptionApi.payWallet({
        plan: planCode,
        idempotency_key: `${planCode}:${Date.now()}:${Math.random().toString(36).slice(2)}`,
      });
      setMessage(
        `Subscription activated successfully. Your ${data.subscription.plan.name} plan is active.`
      );
      setQuote((current) => ({ ...current, wallet_balance: data.wallet_balance }));
      window.setTimeout(() => window.location.assign("/home"), 900);
    } catch (requestError) {
      handlePurchaseError(requestError, "Unable to complete wallet payment.");
    } finally {
      setPaying(false);
    }
  };

  const payStripe = async () => {
    setPaying(true);
    setError("");
    try {
      const { data } = await subscriptionApi.payStripe({ plan: planCode });
      window.location.assign(data.checkout_url);
    } catch (requestError) {
      handlePurchaseError(requestError, "Unable to start Stripe checkout.");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <ExploreLayout>
        <main className="grid min-h-screen place-items-center bg-[#080d12] pt-20 text-slate-300">
          Loading subscription checkout...
        </main>
      </ExploreLayout>
    );
  }

  return (
    <ExploreLayout>
      <main className="min-h-screen bg-[#080d12] px-4 pb-16 pt-24 text-white sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 xl:grid-cols-[1.6fr_.8fr]">
          <div className="space-y-5">
            {eligibility?.eligible === false && <section role="status" className="flex gap-3 rounded-2xl border border-amber-300/25 bg-amber-300/10 p-5 text-amber-100"><AlertTriangle className="mt-0.5 shrink-0 text-amber-300" size={22} /><div><h2 className="font-semibold">{eligibility.pending_payment ? "Payment in Progress" : eligibility.code === "subscription_status_unavailable" ? "Unable to Check Subscription" : "Subscription Already Active"}</h2><p className="mt-1 text-sm leading-6 text-amber-100/80">{eligibility.code === "subscription_status_unavailable" ? "We couldn't verify your subscription status. Please try again shortly." : eligibility.detail || `Your ${eligibility.plan_name || "current"} subscription is within its 30-day period. You can purchase or switch plans when the period is complete.`}</p>{eligibility.restriction_until && <p className="mt-2 flex items-center gap-2 text-xs text-amber-200"><Clock3 size={14} />You can purchase another subscription in {remainingLabel(eligibility.remaining_seconds)} ({new Date(eligibility.restriction_until).toLocaleString()}).</p>}</div></section>}
            <section className="rounded-3xl border border-white/10 bg-[#101820] p-6 shadow-2xl shadow-black/20 sm:p-8">
              <div className="flex items-center gap-4">
                <CreditCard className="text-[#00f5a0]" size={34} />
                <div>
                  <h1 className="text-2xl font-semibold">Payment Method</h1>
                  <p className="text-sm text-slate-300">
                    Choose your preferred payment method to complete your subscription.
                  </p>
                </div>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <PaymentOption
                  selected={method === "WALLET"}
                  icon={WalletCards}
                  title="Wallet"
                  description={`Balance: ${money(quote?.wallet_balance)} · 10% discount`}
                  onClick={() => setMethod("WALLET")}
                />
                <PaymentOption
                  selected={method === "STRIPE"}
                  icon={CreditCard}
                  title="Stripe"
                  description="Dummy payment option for now"
                  onClick={() => setMethod("STRIPE")}
                />
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#101820] p-6 shadow-2xl shadow-black/20 sm:p-8">
              <div className="flex items-center gap-4">
                <Tag className="text-[#00f5a0]" size={34} />
                <div>
                  <h2 className="text-2xl font-semibold">Subscription Plans</h2>
                  <p className="text-sm text-slate-300">
                    Choose the plan that fits your needs.
                  </p>
                </div>
              </div>
              <div className="mt-7 grid gap-5 md:grid-cols-2">
                {plans.map((plan) => (
                  <button
                    type="button"
                    key={plan.code}
                    onClick={() => setPlanCode(plan.code)}
                    className={`relative rounded-2xl p-6 text-left ${
                      plan.code === planCode
                        ? "border border-[#00f5a0] bg-[#112820] shadow-[0_0_24px_rgba(0,245,160,.08)]"
                        : "border border-white/10 bg-[#0b1218]"
                    }`}
                  >
                    {plan.is_popular && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-[#00f5a0] px-4 py-1 text-xs font-semibold text-black">
                        Most Popular
                      </span>
                    )}
                    <h3 className="text-2xl font-semibold text-[#00f5a0]">{plan.name}</h3>
                    <p className="mt-3 text-3xl font-semibold">
                      {money(plan.price)}{" "}
                      <span className="text-sm font-normal text-slate-400">
                        /{plan.billing_duration.toLowerCase()}
                      </span>
                    </p>
                    <p className="mt-3 text-sm text-slate-300">{plan.description}</p>
                    <ul className="mt-5 space-y-3 text-sm text-slate-200">
                      {(plan.features || []).map((feature) => (
                        <li key={feature} className="flex gap-2">
                          <Check className="shrink-0 text-[#00f5a0]" size={18} />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <span className="mt-6 block rounded-lg border border-[#00f5a0] px-4 py-3 text-center font-semibold text-[#00f5a0]">
                      {plan.code === planCode ? "Selected Plan" : "Select Plan"}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <aside className="h-fit rounded-3xl border border-white/10 bg-[#101820] p-6 shadow-2xl shadow-black/20 sm:p-8">
            <h2 className="text-2xl font-semibold">Subscription Summary</h2>
            {selected && (
              <>
                <div className="mt-8 border-b border-white/15 pb-6">
                  <h3 className="text-2xl font-semibold text-[#00f5a0]">{selected.name} Plan</h3>
                  <p className="mt-1 text-slate-300">{selected.billing_duration} subscription</p>
                </div>
                <div className="mt-6 space-y-4 text-sm">
                  <Row label="Subscription Price" value={money(quote?.pricing?.price)} />
                  <Row
                    label="Wallet Discount"
                    value={`- ${money(quote?.pricing?.discount)}`}
                    accent={method === "WALLET"}
                  />
                  <Row label="GST (18%)" value={money(quote?.pricing?.tax)} />
                </div>
                <div className="mt-6 flex justify-between border-t border-white/15 pt-5 text-xl font-semibold">
                  <span>Total Amount</span>
                  <span className="text-[#00f5a0]">{money(quote?.pricing?.total)}</span>
                </div>
                {error && (
                  <p className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
                    {error}
                  </p>
                )}
                {message && (
                  <p className="mt-5 rounded-lg border border-[#00f5a0]/30 bg-[#00f5a0]/10 p-3 text-sm text-[#00f5a0]">
                    {message}
                  </p>
                )}
                {cancelled && <p className="mt-5 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">Stripe checkout was cancelled. No subscription was activated.</p>}
                <button
                  type="button"
                  disabled={
                    paying || eligibilityLoading || eligibility?.eligible === false || !quote ||
                    (method === "WALLET" &&
                      Number(quote?.wallet_balance || 0) < Number(quote?.pricing?.total || 0))
                  }
                  onClick={method === "WALLET" ? payWallet : payStripe}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00e692] px-5 py-4 font-semibold text-black disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
                >
                  {paying ? "Processing..." : "Proceed to Pay"}
                  <ArrowRight size={19} />
                </button>
                <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400">
                  <LockKeyhole size={15} />
                  Secure wallet transaction
                </p>
              </>
            )}
          </aside>
        </div>
        <Link
          to="/home"
          className="mx-auto mt-6 block max-w-7xl text-sm text-slate-400 hover:text-[#00f5a0]"
        >
          ← Back to Eventora
        </Link>
      </main>
    </ExploreLayout>
  );
}

function PaymentOption({ selected, icon: Icon, title, description, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-4 rounded-2xl border p-5 text-left ${
        selected ? "border-[#00f5a0] bg-[#00f5a0]/10" : "border-white/15 bg-black/10"
      }`}
    >
      <Icon className={selected ? "text-[#00f5a0]" : "text-slate-300"} size={28} />
      <span className="flex-1">
        <span className="block text-lg font-semibold">{title}</span>
        <span className="text-sm text-slate-400">{description}</span>
      </span>
      <span
        className={`h-5 w-5 rounded-full border-2 ${
          selected
            ? "border-[#00f5a0] bg-[#00f5a0] shadow-[inset_0_0_0_4px_#111820]"
            : "border-slate-400"
        }`}
      />
    </button>
  );
}

function Row({ label, value, accent }) {
  return (
    <div className="flex justify-between gap-4 text-slate-300">
      <span>{label}</span>
      <span className={accent ? "text-[#00f5a0]" : "text-white"}>{value}</span>
    </div>
  );
}
