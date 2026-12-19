import { useEffect, useState } from "react";
import { Ban, Users, UserRoundCheck } from "lucide-react";

import ConfirmModal from "../../components/ui/ConfirmModal";
import Layout from "../../components/layout/admin/Layout";
import { customersApi } from "../../services/customers";

const PAGE_SIZE = 8;
const EMPTY_STATS = { total_customers: 0, active_customers: 0, blocked_customers: 0 };

const formatRegistered = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "—";

function StatisticCard({ icon: Icon, label, value, tone }) {
  const styles = {
    green: "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300",
    red: "border-red-400/20 bg-red-400/[0.06] text-red-300",
    violet: "border-violet-400/20 bg-violet-400/[0.06] text-violet-200",
  };

  return (
    <article className={`rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:bg-white/[0.07] ${styles[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-300">{label}</p>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-black/20">
          <Icon size={21} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold text-white">{Number(value || 0).toLocaleString("en-IN")}</p>
      <p className="mt-1 text-xs text-slate-500">Registered customer accounts</p>
    </article>
  );
}

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    customersApi
      .list({ page, page_size: PAGE_SIZE })
      .then(({ data }) => {
        if (!active) return;
        setCustomers(data.customers || []);
        setStats(data.statistics || EMPTY_STATS);
        setTotalPages(Math.max(1, data.total_pages || 1));
        setError("");
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.data?.detail || "Unable to load customers. Please try again.");
        setCustomers([]);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [page]);

  const requestStatusChange = (customer, nextStatus) => {
    if (nextStatus === customer.account_status) return;
    setError("");
    setNotice("");
    setSelected({ customer, nextStatus });
  };

  const changePage = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
  };

  const confirmStatusChange = async () => {
    if (!selected || saving) return;
    setSaving(true);
    const { customer, nextStatus } = selected;
    try {
      const operation = nextStatus === "BLOCKED" ? customersApi.block : customersApi.unblock;
      const { data } = await operation(customer.id);
      setCustomers((current) => current.map((item) => item.id === customer.id ? data.customer : item));
      setStats(data.statistics || stats);
      setNotice(data.detail || `Customer ${nextStatus === "BLOCKED" ? "blocked" : "unblocked"} successfully.`);
      setSelected(null);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Unable to update this customer’s account status.");
    } finally {
      setSaving(false);
    }
  };

  const blocking = selected?.nextStatus === "BLOCKED";

  return (
    <Layout>
      <main className="min-h-screen bg-[#0f0c29] px-5 py-10 text-white sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm uppercase tracking-[.25em] text-[#00ff85]">Customer management</p>
          <h1 className="mt-2 text-4xl font-light">Customers</h1>
          <p className="mt-2 text-gray-400">View customer accounts and manage access to EventOra.</p>

          <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Customer statistics">
            <StatisticCard icon={Users} label="Total Customers" value={stats.total_customers} tone="violet" />
            <StatisticCard icon={UserRoundCheck} label="Active Customers" value={stats.active_customers} tone="green" />
            <StatisticCard icon={Ban} label="Blocked Customers" value={stats.blocked_customers} tone="red" />
          </section>

          {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{notice}</p>}
          {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</p>}

          <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-xl shadow-black/10">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.03] text-gray-400">
                  <tr>
                    {["Username", "Email", "Registered Date & Time", "Status", "Action"].map((heading) => (
                      <th key={heading} className="px-5 py-4 font-medium">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {customers.map((customer) => {
                    const isBlocked = customer.account_status === "BLOCKED";
                    return (
                      <tr key={customer.id} className="transition hover:bg-white/[0.025]">
                        <td className="px-5 py-4 font-medium text-white">{customer.username}</td>
                        <td className="px-5 py-4 text-slate-300">{customer.email}</td>
                        <td className="px-5 py-4 text-slate-400">{formatRegistered(customer.date_joined)}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${isBlocked ? "bg-red-400/15 text-red-200" : "bg-emerald-400/15 text-emerald-200"}`}>
                            {isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            aria-label={`${isBlocked ? "Unblock" : "Block"} ${customer.username}`}
                            value={customer.account_status}
                            disabled={saving}
                            onChange={(event) => requestStatusChange(customer, event.target.value)}
                            className={`min-w-32 rounded-lg border bg-[#11102a] px-3 py-2 text-sm outline-none transition focus:ring-2 disabled:cursor-wait disabled:opacity-60 ${isBlocked ? "border-red-400/30 text-red-200 focus:ring-red-400/20" : "border-white/15 text-slate-200 focus:border-[#00ff85]/50 focus:ring-[#00ff85]/15"}`}
                          >
                            <option value="ACTIVE">{isBlocked ? "Unblock → Active" : "Active"}</option>
                            <option value="BLOCKED">{isBlocked ? "Blocked" : "Block customer"}</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {loading && <p className="py-10 text-center text-sm text-slate-400">Loading customers…</p>}
            {!loading && !error && customers.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No customers found.</p>}

            {totalPages > 1 && (
              <nav className="flex items-center justify-center gap-2 border-t border-white/10 px-4 py-4" aria-label="Customer pages">
                <button type="button" disabled={page === 1 || loading} onClick={() => changePage(page - 1)} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                <span className="px-2 text-sm text-slate-400">Page {page} of {totalPages}</span>
                <button type="button" disabled={page === totalPages || loading} onClick={() => changePage(page + 1)} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">Next</button>
              </nav>
            )}
          </section>
        </div>
      </main>

      {selected && (
        <ConfirmModal
          type={blocking ? "block" : "unblock"}
          title={blocking ? "Block Customer?" : "Unblock Customer?"}
          message={blocking
            ? `Are you sure you want to block ${selected.customer.username}? This customer will immediately lose access to their EventOra account until it is unblocked.`
            : `Are you sure you want to unblock ${selected.customer.username}? This customer will be able to sign in and use their EventOra account again.`}
          confirmLabel={blocking ? "Yes, Block Customer" : "Yes, Unblock Customer"}
          loading={saving}
          onCancel={() => !saving && setSelected(null)}
          onConfirm={confirmStatusChange}
        />
      )}
    </Layout>
  );
}
