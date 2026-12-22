import { useEffect, useState } from "react";
import { CheckCircle2, Ticket as TicketIcon, XCircle } from "lucide-react";
import ProfileEditor from "../../components/home/ProfileEditor";
import Sidebar from "../../components/layout/profile/UserProfile";
import ConfirmModal from "../../components/ui/ConfirmModal";
import DigitalTicket from "../booking/DigitalTicket";
import TicketPurchaseSummary from "../booking/TicketPurchaseSummary";
import { BookingCard } from "../home/UserProfile";
import { ticketsApi } from "../../services/tickets";

export default function MyTickets() {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ tickets_booked: 0, cancelled_tickets: 0 });
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [summary, setSummary] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    setLoading(true);
    ticketsApi
      .profile({ page })
      .then(({ data }) => {
        setBookings(data.bookings || []);
        setStats(data);
        setPage(data.page || page);
        setPageCount(data.page_count || 1);
        setError("");
      })
      .catch(() => setError("Unable to load your tickets."))
      .finally(() => setLoading(false));
  };

  // Page changes trigger a fresh server query; the loading state is intentional here.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [page]);

  const cancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await ticketsApi.cancelBooking(cancelTarget.id);
      setCancelTarget(null);
      load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Unable to cancel this booking.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <ProfileEditor
      Sidebar={Sidebar}
      stats={[
        { label: "Total Tickets", value: stats.tickets_booked, icon: TicketIcon },
        { label: "Cancelled Tickets", value: stats.cancelled_tickets, icon: XCircle },
      ]}
    >
      {error && (
        <p className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      <section className="rounded-2xl border border-white/10 bg-[#171e2b] p-5 sm:p-7">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="text-[#00ff85]" size={20} />
          <div>
            <h2 className="text-xl font-semibold">My Tickets</h2>
            <p className="text-sm text-slate-400">
              Your complete booking history, including completed and cancelled tickets.
            </p>
          </div>
        </div>
        {loading ? (
          <p className="p-12 text-center text-sm text-slate-400">Loading your tickets...</p>
        ) : bookings.length ? (
          <div className="mt-5 grid gap-3">
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onQr={setSelected}
                onMore={setSummary}
                onCancel={setCancelTarget}
              />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl border border-dashed border-white/10 p-12 text-center text-sm text-slate-400">
            No booked tickets found.
          </p>
        )}
      </section>
      {!loading && pageCount > 1 && (
        <nav className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-lg border border-white/15 px-3 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
            <button
              type="button"
              key={number}
              onClick={() => setPage(number)}
              className={`h-9 min-w-9 rounded-lg px-3 text-sm ${
                number === page ? "bg-[#00ff85] text-black" : "border border-white/15 text-slate-300"
              }`}
            >
              {number}
            </button>
          ))}
          <button
            type="button"
            disabled={page === pageCount}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-white/15 px-3 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
      {selected && (
        <DigitalTicket
          ticket={selected.ticket}
          totalTickets={selected.ticket_count}
          onClose={() => setSelected(null)}
        />
      )}
      {summary && <TicketPurchaseSummary booking={summary} onClose={() => setSummary(null)} />}
      {cancelTarget && (
        <ConfirmModal
          type="cancel"
          title="Cancel Ticket?"
          message="Are you sure you want to cancel this ticket? Once cancelled, this action cannot be undone. Your applicable refund will be processed according to the refund policy."
          confirmLabel="Yes, Cancel Ticket"
          cancelLabel="Keep Ticket"
          loading={cancelling}
          onCancel={() => !cancelling && setCancelTarget(null)}
          onConfirm={cancelBooking}
        />
      )}
    </ProfileEditor>
  );
}