import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { subscriptionApi } from "../../services/subscription";

const money = (value) => Number(value || 0) === 0 ? "Free" : `\u20b9${Number(value).toLocaleString("en-IN")}`;

export default function SubscriptionPlan() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { subscriptionApi.plans().then(({ data }) => setPlans(data.plans || [])).catch(() => setPlans([])).finally(() => setLoading(false)); }, []);
  return <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0f0c29] to-[#24243e] px-5 py-12 sm:px-8"><div className="relative z-10"><p className="text-sm font-semibold uppercase tracking-[.25em] text-[#00ff85]">Plans for every community</p><h2 className="mt-3 text-3xl font-light text-white sm:text-4xl">Choose how you want <span className="bg-[#00ff85] px-2 font-normal text-black">experience</span> Eventora.</h2>{loading ? <p className="mt-8 text-slate-400">Loading subscription plans...</p> : <div className="mt-8 grid gap-5 lg:grid-cols-3">{plans.map((plan) => <article key={plan.code} className={`relative rounded-2xl p-6 ${plan.is_popular ? "bg-gray-900 ring-2 ring-[#00ff85]" : "bg-white/10 ring-1 ring-white/10"}`}>{plan.is_popular && <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-[#00ff85] px-4 py-1 text-xs font-semibold text-black">Most Popular</span>}<h3 className="text-lg font-semibold text-[#00ff85]">{plan.name}</h3><p className="mt-3 text-4xl font-semibold text-white">{money(plan.price)}<span className="text-sm font-normal text-gray-400">{plan.billing_duration !== "Free" ? `/${plan.billing_duration.toLowerCase()}` : ""}</span></p><p className="mt-3 text-sm text-gray-400">{plan.description}</p><ul className="mt-5 space-y-3 text-sm text-gray-200">{(plan.features || []).map((feature) => <li key={feature} className="flex gap-2"><Check className="shrink-0 text-[#00ff85]" size={18} />{feature}</li>)}</ul><Link to={`/subscription/checkout?plan=${encodeURIComponent(plan.code)}`} className="mt-6 block rounded-lg bg-[#00ff85] px-4 py-2.5 text-center text-sm font-semibold text-black hover:bg-[#00cc6a]">Select Plan</Link></article>)}</div>}{!loading && !plans.length && <p className="mt-8 text-slate-400">Subscription plans are currently unavailable.</p>}</div></section>;
}
