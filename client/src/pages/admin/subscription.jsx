import { useEffect, useState } from "react";
import { CheckCircle2, Pencil, Search, Users, Crown, Sparkles, Clock3, X } from "lucide-react";

import Layout from "../../components/layout/admin/Layout";
import SubscriptionPlanPriceModal from "../../components/admin/SubscriptionPlanPriceModal";
import { subscriptionReportApi } from "../../services/subscriptionReport";

const date = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const cards = [
  ["total_subscribers", "Total Subscribers", Users, "text-[#00ff85]"],
  ["vip_users", "VIP Users", Crown, "text-violet-300"],
  ["premium_users", "Premium Users", Sparkles, "text-amber-300"],
  ["expiring_soon", "Expiring Soon", Clock3, "text-orange-300"],
];

const subtitles = {
  total_subscribers: "VIP and Premium accounts",
  vip_users: "All active VIP subscription accounts",
  premium_users: "All active Premium subscription accounts",
  expiring_soon: "Next 5 days",
};

export default function Subscription() {
  const [data, setData] = useState({
    overview: {},
    subscriptions: [],
    page: 1,
    page_count: 1,
  });
  const [filters, setFilters] = useState({ q: "", plan: "ALL", page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [priceNotice, setPriceNotice] = useState("");

  useEffect(() => {
    let active = true;
    subscriptionReportApi
      .list(filters)
      .then(({ data: response }) => active && (setData(response), setError("")))
      .catch(() => active && setError("Unable to load subscription data."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [filters]);

  const update = (key, value) =>
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  const overview = data.overview || {};

  return (
    <Layout>
      <main className="min-h-screen bg-[#0f0c29] px-5 py-8 text-white sm:px-10">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm uppercase tracking-[.25em] text-[#00ff85]">
            Subscriptions
          </p>
          <h1 className="mt-2 text-3xl font-light">Subscription Overview</h1>
          {priceNotice && <div role="status" className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#00ff85]/25 bg-[#00ff85]/10 px-4 py-3 text-sm text-[#b8ffdf]"><span className="flex items-center gap-2"><CheckCircle2 size={18} className="shrink-0 text-[#00ff85]" />{priceNotice}</span><button type="button" aria-label="Dismiss notification" onClick={() => setPriceNotice("")} className="rounded p-1 text-slate-300 hover:bg-white/10"><X size={17} /></button></div>}

          <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(([key, label, Icon, color]) => (
              <article
                key={key}
                className="rounded-xl border border-white/10 bg-white/[0.04] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400">{label}</p>
                  <Icon size={18} className={color} />
                </div>
                <p className="mt-3 text-2xl font-semibold">
                  {Number(overview[key] || 0).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-slate-500">{subtitles[key]}</p>
              </article>
            ))}
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">
              <h2 className="text-xl font-semibold">Subscription Management</h2>
              <label className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm">
                <Search size={15} className="text-slate-400" />
                <input
                  value={filters.q}
                  onChange={(event) => update("q", event.target.value)}
                  placeholder="Search users..."
                  className="w-48 bg-transparent outline-none placeholder:text-slate-500"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
              <select
                value={filters.plan}
                onChange={(event) => update("plan", event.target.value)}
                className="rounded-lg border border-white/15 bg-[#15132c] px-3 py-2 text-sm"
              >
                <option value="ALL">All Subscriptions</option>
                <option value="VIP">VIP</option>
                <option value="PREMIUM">Premium</option>
              </select>
              <button
                type="button"
                onClick={() => { setPriceNotice(""); setShowPlanModal(true); }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#00ff85]/40 bg-[#00ff85]/10 px-4 py-2 text-sm font-semibold text-[#00ff85] transition hover:border-[#00ff85] hover:bg-[#00ff85]/20"
              >
                <Pencil size={16} />
                Subscription Plan
              </button>
            </div>
            {error && <p className="p-5 text-sm text-red-300">{error}</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-slate-500">
                  <tr>
                    {[
                      "Name",
                      "Email",
                      "Account Type",
                      "Subscription Type",
                      "Start Date",
                      "Validity / Expiry",
                      "Status",
                    ].map((heading) => (
                      <th key={heading} className="px-5 py-4">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!loading &&
                    data.subscriptions.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-white/5 hover:bg-white/[0.03]"
                      >
                        <td className="px-5 py-4 font-medium">{item.name}</td>
                        <td className="px-5 py-4 text-slate-300">{item.email}</td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-white/10 px-2 py-1 text-xs">
                            {item.account_type}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-[#00ff85]">
                          {item.subscription_type}
                        </td>
                        <td className="px-5 py-4 text-slate-300">
                          {date(item.start_date)}
                        </td>
                        <td className="px-5 py-4 text-slate-300">
                          {date(item.expiry_date)}
                        </td>
                        <td
                          className={`px-5 py-4 ${
                            item.status === "Expired"
                              ? "text-red-300"
                              : "text-[#00ff85]"
                          }`}
                        >
                          {item.status}
                        </td>
                      </tr>
                    ))}
                  {!loading && !data.subscriptions.length && (
                    <tr>
                      <td
                        colSpan="7"
                        className="px-5 py-12 text-center text-slate-500"
                      >
                        No paid subscriptions found.
                      </td>
                    </tr>
                  )}
                  {loading && (
                    <tr>
                      <td
                        colSpan="7"
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        Loading subscriptions...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-white/10 p-5 text-sm text-slate-400">
              <span>
                Page {data.page || 1} of {data.page_count || 1}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={(data.page || 1) <= 1}
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      page: current.page - 1,
                    }))
                  }
                  className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={(data.page || 1) >= (data.page_count || 1)}
                  onClick={() =>
                    setFilters((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                  className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
      {showPlanModal && <SubscriptionPlanPriceModal onClose={() => setShowPlanModal(false)} onSaved={() => { setShowPlanModal(false); setPriceNotice("Subscription plan prices updated successfully."); }} />}
    </Layout>
  );
}
