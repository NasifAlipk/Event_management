import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ExploreLayout from "../../components/layout/Explore/Layout";
import { subscriptionApi } from "../../services/subscription";

export default function SubscriptionPaymentResult() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [status, setStatus] = useState("PENDING");
  const [error, setError] = useState(sessionId ? "" : "Missing Stripe session reference.");

  useEffect(() => {
    if (!sessionId) return undefined;
    let active = true;
    const startedAt = Date.now();
    let timer;
    const check = async () => {
      try {
        const { data } = await subscriptionApi.stripeStatus(sessionId);
        if (!active) return;
        setStatus(data.status);
        if (data.status === "PAID" && data.subscription?.status === "ACTIVE") { window.location.replace("/home"); return; }
        if (data.status === "PENDING" && Date.now() - startedAt < 120000) timer = setTimeout(check, 2000);
        else if (data.status !== "PENDING") setError("The subscription payment was not completed. No subscription was activated.");
        else setError("Payment received. Webhook confirmation is taking longer than expected. Please check again shortly.");
      } catch (requestError) {
        if (active && Date.now() - startedAt < 120000) timer = setTimeout(check, 3000);
        else if (active) setError(requestError.response?.data?.detail || "Unable to verify payment right now.");
      }
    };
    check();
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [sessionId]);

  return <ExploreLayout><main className="grid min-h-screen place-items-center bg-[#080d12] px-5 pt-20 text-white"><section className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#101820] p-8 text-center"><h1 className="text-2xl font-semibold">{status === "PAID" ? "Subscription activated" : "Confirming your subscription"}</h1><p className="mt-3 text-slate-300">{error || (status === "PENDING" ? "We are verifying your Stripe payment securely." : status === "PAID" ? "Redirecting you to Eventora..." : "The payment was not completed; no subscription was activated.")}</p><Link className="mt-6 inline-block text-[#00f5a0]" to="/home">Return to Eventora</Link></section></main></ExploreLayout>;
}
