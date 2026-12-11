import { useEffect, useState } from "react";
import { ArrowDownLeft, CalendarDays, Filter } from "lucide-react";
import ProfileEditor from "../../components/home/ProfileEditor";
import Sidebar from "../../components/layout/profile/OrganizerProfile";
import { organizerWalletApi } from "../../services/organizerWallet";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const money = (value) => currency.format(Number(value || 0));

export default function OrgainzerWallet() {
  const [data, setData] = useState({
    balance: 0,
    transactions: [],
    total_pages: 1,
    page: 1,
  });
  const [filters, setFilters] = useState({
    type: "ALL",
    period: "ALL",
    page: 1,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    organizerWalletApi
      .get(filters)
      .then(({ data: value }) => setData(value))
      .finally(() => setLoading(false));
  }, [filters]);

  const change = (key, value) =>
    setFilters((old) => ({ ...old, [key]: value, page: 1 }));

  return (
    <ProfileEditor Sidebar={Sidebar} stats={[]}>
      <div className="space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-[#00ff85]/40 bg-gradient-to-br from-[#0b2c28] to-[#071313] p-7 sm:p-10">
          <p className="text-sm tracking-wide text-slate-300">CURRENT BALANCE</p>
          <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">
            {money(data.balance)}
          </h1>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101c1d]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <ArrowDownLeft className="text-[#00ff85]" />
              Transaction History
            </h2>

            <div className="flex gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-[#00ff85]/40 px-3 py-2 text-sm">
                <CalendarDays size={15} />
                <select
                  value={filters.period}
                  onChange={(e) => change("period", e.target.value)}
                  className="bg-transparent outline-none"
                >
                  <option value="ALL">All Time</option>
                  <option value="30">Last 30 Days</option>
                  <option value="90">Last 90 Days</option>
                </select>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm">
                <Filter size={15} />
                <select
                  value={filters.type}
                  onChange={(e) => change("type", e.target.value)}
                  className="bg-transparent outline-none"
                >
                  <option value="ALL">All</option>
                  <option value="EVENT_TOTAL">Event Total</option>
                  <option value="REFUND">Refunds</option>
                  <option value="SUBSCRIPTION_PURCHASE">
                    Subscription Purchase
                  </option>
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <p className="p-10 text-center text-slate-400">Loading wallet...</p>
          ) : data.transactions.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase text-slate-500">
                  <tr>
                    {[
                      "Date & Time",
                      "Event / Description",
                      "Reason",
                      "Amount",
                      "Balance",
                    ].map((h) => (
                      <th key={h} className="px-5 py-4">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((item) => (
                    <tr key={item.id} className="border-b border-white/5">
                      <td className="px-5 py-4 text-slate-300">
                        {new Date(item.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium">
                          {item.event_name || "Eventora"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.description}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            item.transaction_type === "CREDIT"
                              ? "bg-[#00ff85]/15 text-[#00ff85]"
                              : "bg-red-400/15 text-red-300"
                          }`}
                        >
                          {item.reason.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td
                        className={`px-5 py-4 font-semibold ${
                          item.transaction_type === "CREDIT"
                            ? "text-[#00ff85]"
                            : "text-red-300"
                        }`}
                      >
                        {item.transaction_type === "CREDIT" ? "+" : "-"}
                        {money(item.amount)}
                      </td>
                      <td className="px-5 py-4 font-medium">
                        {money(item.balance_after)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-10 text-center text-slate-400">
              No organizer transactions yet.
            </p>
          )}

          <div className="flex justify-center gap-2 p-4">
            {Array.from({ length: data.total_pages }, (_, i) => i + 1).map(
              (p) => (
                <button
                  key={p}
                  onClick={() => setFilters((old) => ({ ...old, page: p }))}
                  className={`rounded px-3 py-1 ${
                    p === filters.page
                      ? "bg-[#00ff85] text-black"
                      : "border border-white/10"
                  }`}
                >
                  {p}
                </button>
              )
            )}
          </div>
        </section>
      </div>
    </ProfileEditor>
  );
}