import { useEffect, useState } from "react";
import Layout from "../../components/layout/admin/Layout";
import api from "../../services/api";

const PAGE_SIZE = 9;

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get("/admin/customers/", { params: { page, page_size: PAGE_SIZE } })
      .then(({ data }) => {
        if (!active) return;
        setCustomers(data.users || data.results || []);
        setTotalPages(
          Math.max(
            1,
            data.total_pages || Math.ceil((data.count || 0) / PAGE_SIZE)
          )
        );
      })
      .catch(() => active && setCustomers([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <Layout>
      <main className="min-h-screen bg-[#0f0c29] px-5 py-12 text-white sm:px-10">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm uppercase tracking-[.25em] text-[#00ff85]">
            Customer management
          </p>
          <h1 className="mt-2 text-4xl font-light">Customers</h1>
          <p className="mt-2 text-gray-400">
            All normal users registered on Eventora.
          </p>

          <section className="mt-10 overflow-x-auto rounded-2xl border border-white/10 bg-white/5 p-6">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-white/10 text-gray-400">
                <tr>
                  {[
                    "Username",
                    "Email",
                    "Registered, Date & Time",
                    "Role",
                  ].map((heading) => (
                    <th key={heading} className="px-3 py-3">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} className="border-b border-white/5">
                    <td className="px-3 py-4 font-medium">
                      {customer.username}
                    </td>
                    <td className="px-3 py-4 text-gray-300">
                      {customer.email}
                    </td>
                    <td className="px-3 py-4 text-gray-400">
                      {customer.date_joined
                        ? new Date(customer.date_joined).toLocaleString()
                        : ""}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-[#00ff85]/15 px-2 py-1 text-xs text-[#00ff85]">
                        {customer.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && customers.length === 0 && (
              <p className="py-8 text-center text-gray-400">
                No customers found.
              </p>
            )}

            {loading && (
              <p className="py-8 text-center text-gray-400">
                Loading customers
              </p>
            )}

            {totalPages > 1 && (
              <nav
                className="mt-6 flex items-center justify-center gap-2"
                aria-label="Customer pages"
              >
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((value) => value - 1)}
                  className="rounded border border-white/10 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (number) => (
                    <button
                      type="button"
                      key={number}
                      onClick={() => setPage(number)}
                      className={`rounded px-3 py-2 text-sm ${
                        number === page
                          ? "bg-[#00ff85] text-black"
                          : "border border-white/10"
                      }`}
                    >
                      {number}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded border border-white/10 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>
    </Layout>
  );
}