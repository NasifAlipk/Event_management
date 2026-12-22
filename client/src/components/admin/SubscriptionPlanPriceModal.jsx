import { useEffect, useState } from "react";
import { AlertCircle, Check, LoaderCircle, X } from "lucide-react";
import { subscriptionApi } from "../../services/subscription";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function firstMessage(data) {
  if (typeof data?.detail === "string") return data.detail;
  for (const value of Object.values(data || {})) {
    if (Array.isArray(value) && value.length) return String(value[0]);
    if (typeof value === "string") return value;
  }
  return "Unable to save subscription prices. Please try again.";
}

export default function SubscriptionPlanPriceModal({ onClose, onSaved }) {
  const [plans, setPlans] = useState([]);
  const [prices, setPrices] = useState({ vip: "", premium: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    subscriptionApi.adminPlans()
      .then(({ data }) => {
        if (!active) return;
        const currentPlans = data.plans || [];
        setPlans(currentPlans);
        setPrices({
          vip: String(currentPlans.find((plan) => plan.code === "vip")?.price ?? ""),
          premium: String(currentPlans.find((plan) => plan.code === "premium")?.price ?? ""),
        });
      })
      .catch((requestError) => active && setError(firstMessage(requestError.response?.data)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const close = () => {
    if (!saving) onClose();
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving || loading || plans.length !== 2) return;
    setSaving(true);
    setError("");
    try {
      const { data } = await subscriptionApi.updateAdminPrices({
        vip_price: prices.vip,
        premium_price: prices.premium,
      });
      const updatedPlans = data.plans || [];
      setPlans(updatedPlans);
      setPrices({
        vip: String(updatedPlans.find((plan) => plan.code === "vip")?.price ?? ""),
        premium: String(updatedPlans.find((plan) => plan.code === "premium")?.price ?? ""),
      });
      onSaved(updatedPlans);
    } catch (requestError) {
      setError(firstMessage(requestError.response?.data));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-subscription-plans-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#101820] text-white shadow-2xl shadow-black/50"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-5 border-b border-white/10 bg-[#101820] px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-[#00ff85]">Subscription settings</p>
            <h2 id="manage-subscription-plans-title" className="mt-1 text-xl font-semibold sm:text-2xl">Manage Subscription Plans</h2>
            <p className="mt-2 text-sm text-slate-400">View and update the pricing of your EventOra subscription plans.</p>
          </div>
          <button type="button" onClick={close} disabled={saving} aria-label="Close subscription plan settings" className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50">
            <X size={20} />
          </button>
        </header>

        <form onSubmit={save} className="space-y-5 p-5 sm:p-7">
          {loading && <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400"><LoaderCircle className="animate-spin text-[#00ff85]" size={19} />Loading current plans...</div>}

          {!loading && plans.map((plan) => (
            <article key={plan.code} className="rounded-xl border border-white/10 bg-[#0b1218] p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[#00ff85]">{plan.name} Plan</h3>
                  <p className="mt-1 text-sm text-slate-400">Current price: <span className="font-semibold text-white">{money(plan.price)}</span></p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">{plan.duration_days} days</span>
              </div>

              <label htmlFor={`${plan.code}-price`} className="mt-4 block text-sm font-medium text-slate-200">New price (INR)</label>
              <div className="mt-2 flex items-center rounded-lg border border-white/15 bg-[#111b23] focus-within:border-[#00ff85]/60">
                <span className="pl-3 text-slate-400">₹</span>
                <input
                  id={`${plan.code}-price`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  required
                  value={prices[plan.code]}
                  onChange={(event) => setPrices((current) => ({ ...current, [plan.code]: event.target.value }))}
                  disabled={loading || saving}
                  className="w-full bg-transparent px-3 py-2.5 text-white outline-none disabled:opacity-60"
                />
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Plan features</p>
                <ul className="mt-2 grid gap-x-5 gap-y-1.5 text-sm text-slate-300 sm:grid-cols-2">
                  {(plan.features || []).map((feature) => <li key={feature} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#00ff85]" />{feature}</li>)}
                </ul>
              </div>
            </article>
          ))}

          {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-200"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</p>}

          <footer className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} disabled={saving} className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={loading || saving || plans.length !== 2} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00ff85] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#00d977] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300">
              {saving && <LoaderCircle className="animate-spin" size={17} />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
