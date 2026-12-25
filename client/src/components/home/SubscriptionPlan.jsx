import { useEffect, useState } from "react";
import { AlertTriangle, Check, Clock3, X } from "lucide-react";
import { Link } from "react-router-dom";
import { subscriptionApi } from "../../services/subscription";
import { useAuth } from "../../hooks/useAuth";

const money = (value) =>
  Number(value || 0) === 0
    ? "Free"
    : `\u20b9${Number(value).toLocaleString("en-IN")}`;

function remainingLabel(seconds = 0) {
  const hours = Math.ceil(seconds / 3600);
  const days = Math.floor(hours / 24);
  const leftoverHours = hours % 24;
  if (days)
    return `${days} day${days === 1 ? "" : "s"}${leftoverHours ? ` and ${leftoverHours} hour${leftoverHours === 1 ? "" : "s"}` : ""}`;
  return `${Math.max(1, hours)} hour${hours === 1 ? "" : "s"}`;
}

export default function SubscriptionPlan() {
  const { user, isLoading: authLoading } = useAuth();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eligibilityState, setEligibilityState] = useState(null);
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => {
    subscriptionApi
      .plans()
      .then(({ data }) => setPlans(data.plans || []))
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!authLoading && ["USER", "ORGANIZER"].includes(user?.role)) {
      subscriptionApi
        .eligibility()
        .then(({ data }) => mounted && setEligibilityState({ userId: user.id, data }))
        .catch(
          () =>
            mounted &&
            setEligibilityState({
              userId: user.id,
              data: { eligible: false, code: "subscription_status_unavailable" },
            })
        );
    }
    return () => {
      mounted = false;
    };
  }, [authLoading, user?.id, user?.role]);

  const isCustomer = ["USER", "ORGANIZER"].includes(user?.role);
  const eligibility = isCustomer
    ? eligibilityState?.userId === user.id
      ? eligibilityState.data
      : null
    : { eligible: true };
  const eligibilityLoading = authLoading || (isCustomer && !eligibility);
  const restricted =
    eligibility?.code === "subscription_restricted" ||
    eligibility?.code === "subscription_payment_pending";
  const purchaseUnavailable =
    restricted ||
    (eligibility && !eligibility.eligible) ||
    authLoading ||
    eligibilityLoading;
  const restrictionMessage =
    eligibility?.code === "subscription_status_unavailable"
      ? "We couldn't verify your subscription status. Please try again shortly."
      : eligibility?.pending_payment
        ? eligibility.detail
        : `Your ${eligibility?.plan_name || "current"} subscription was recently purchased. You can purchase or switch plans after the 30-day period is complete.${eligibility?.remaining_seconds ? ` You can purchase another subscription in ${remainingLabel(eligibility.remaining_seconds)}.` : ""}`;

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0f0c29] to-[#24243e] px-5 py-12 sm:px-8">
        <div className="relative z-10">
          <p className="text-sm font-semibold uppercase tracking-[.25em] text-[#00ff85]">
            Plans for every community
          </p>
          <h2 className="mt-3 text-3xl font-light text-white sm:text-4xl">
            Choose how you want{" "}
            <span className="bg-[#00ff85] px-2 font-normal text-black">
              experience
            </span>{" "}
            Eventora.
          </h2>
          {loading ? (
            <p className="mt-8 text-slate-400">Loading subscription plans...</p>
          ) : (
            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <article
                  key={plan.code}
                  className={`relative rounded-2xl p-6 ${
                    plan.is_popular
                      ? "bg-gray-900 ring-2 ring-[#00ff85]"
                      : "bg-white/10 ring-1 ring-white/10"
                  }`}
                >
                  {plan.is_popular && (
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-[#00ff85] px-4 py-1 text-xs font-semibold text-black">
                      Most Popular
                    </span>
                  )}
                  <h3 className="text-lg font-semibold text-[#00ff85]">
                    {plan.name}
                  </h3>
                  <p className="mt-3 text-4xl font-semibold text-white">
                    {money(plan.price)}
                    <span className="text-sm font-normal text-gray-400">
                      {plan.billing_duration !== "Free"
                        ? `/${plan.billing_duration.toLowerCase()}`
                        : ""}
                    </span>
                  </p>
                  <p className="mt-3 text-sm text-gray-400">
                    {plan.description}
                  </p>
                  <ul className="mt-5 space-y-3 text-sm text-gray-200">
                    {(plan.features || []).map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <Check className="shrink-0 text-[#00ff85]" size={18} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  {purchaseUnavailable ? (
                    <button
                      type="button"
                      disabled={eligibilityLoading || authLoading}
                      onClick={() => setShowNotice(true)}
                      className={`mt-6 block w-full rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${
                        restricted
                          ? "border border-amber-300/40 bg-amber-300/10 text-amber-200"
                          : "bg-slate-600 text-slate-300"
                      }`}
                    >
                      {restricted
                        ? "Purchase unavailable"
                        : eligibilityLoading || authLoading
                          ? "Checking availability..."
                          : "Availability unavailable"}
                    </button>
                  ) : (
                    <Link
                      to={`/subscription/checkout?plan=${encodeURIComponent(plan.code)}`}
                      className="mt-6 block rounded-lg bg-[#00ff85] px-4 py-2.5 text-center text-sm font-semibold text-black hover:bg-[#00cc6a]"
                    >
                      Select Plan
                    </Link>
                  )}
                </article>
              ))}
            </div>
          )}
          {!loading && !plans.length && (
            <p className="mt-8 text-slate-400">
              Subscription plans are currently unavailable.
            </p>
          )}
        </div>
      </section>
      {showNotice && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setShowNotice(false)
          }
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="subscription-restriction-title"
            className="w-full max-w-md rounded-2xl border border-amber-300/25 bg-[#101820] p-6 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-amber-300/10 p-2.5 text-amber-300">
                  <AlertTriangle size={22} />
                </span>
                <div>
                  <h2
                    id="subscription-restriction-title"
                    className="text-lg font-semibold"
                  >
                    {eligibility?.pending_payment
                      ? "Payment in Progress"
                      : eligibility?.code === "subscription_status_unavailable"
                        ? "Unable to Check Subscription"
                        : "Subscription Already Active"}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {restrictionMessage}
                  </p>
                  {eligibility?.restriction_until && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-amber-200">
                      <Clock3 size={15} />
                      Available{" "}
                      {new Date(eligibility.restriction_until).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <button
                aria-label="Close"
                onClick={() => setShowNotice(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>
            <button
              onClick={() => setShowNotice(false)}
              className="mt-6 w-full rounded-xl bg-[#00ff85] px-4 py-2.5 font-semibold text-black hover:bg-[#00cc6a]"
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </>
  );
}