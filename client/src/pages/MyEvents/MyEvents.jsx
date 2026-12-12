import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  PlusCircle,
  QrCode,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import Header from "../../components/home/Header";
import Sidebar from "../../components/layout/profile/OrganizerProfile";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { OrganizerEventCard } from "../home/OrganizerProfile";
import { eventsApi } from "../../services/events";

export default function MyEvents() {
  const [data, setData] = useState({
    events: [],
    organized_events: 0,
    completed_events: 0,
    page: 1,
    page_count: 1,
  });
  const [page, setPage] = useState(1);
  const [selectedCancel, setSelectedCancel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [scannerEvents, setScannerEvents] = useState([]);
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    return eventsApi
      .myEvents({ page })
      .then(({ data: response }) => {
        setData(response);
        setError("");
      })
      .catch((requestError) =>
        setError(requestError.response?.data?.detail || "Unable to load your events.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    eventsApi
      .myEvents({ page })
      .then(({ data: response }) => active && (setData(response), setError("")))
      .catch(
        (requestError) =>
          active &&
          setError(requestError.response?.data?.detail || "Unable to load your events.")
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page]);

  const cancelEvent = async () => {
    if (!selectedCancel) return;
    setCancelling(true);
    try {
      await eventsApi.cancel(selectedCancel.id);
      setSelectedCancel(null);
      setMessage("Event cancelled successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Unable to cancel this event.");
    } finally {
      setCancelling(false);
    }
  };

  const openScanner = async () => {
    setScannerOpen(true);
    setScannerLoading(true);
    try {
      const response = await eventsApi.verificationEvents();
      setScannerEvents(response.data.events || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail || "Unable to load events for scanning."
      );
    } finally {
      setScannerLoading(false);
    }
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#0d1420] px-4 pb-16 pt-24 text-white sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 lg:grid-cols-[210px_1fr]">
            <Sidebar />

            <section className="min-w-0">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[.25em] text-[#00ff85]">
                    Organizer account
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold">My Events</h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Manage every event created by you.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Link
                    to="/events/add"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#00ff85] px-3 py-2 text-sm font-semibold text-black"
                  >
                    <PlusCircle size={16} /> Add Event
                  </Link>
                  <button
                    type="button"
                    onClick={openScanner}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#00ff85]/40 px-3 py-2 text-sm text-[#00ff85]"
                  >
                    <QrCode size={16} /> QR Scanning
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <article className="rounded-2xl border border-white/10 bg-[#171e2b] p-5">
                  <p className="text-sm text-slate-400">Organized Events</p>
                  <p className="mt-2 text-3xl font-semibold text-[#00ff85]">
                    {data.organized_events}
                  </p>
                </article>
                <article className="rounded-2xl border border-white/10 bg-[#171e2b] p-5">
                  <p className="text-sm text-slate-400">Completed Events</p>
                  <p className="mt-2 text-3xl font-semibold text-[#00ff85]">
                    {data.completed_events}
                  </p>
                </article>
              </div>

              {(message || error) && (
                <div
                  className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
                    error
                      ? "border-red-400/30 bg-red-400/10 text-red-200"
                      : "border-[#00ff85]/30 bg-[#00ff85]/10 text-[#00ff85]"
                  }`}
                >
                  {error || message}
                </div>
              )}

              <section className="mt-5 rounded-2xl border border-white/10 bg-[#171e2b] p-5">
                <div className="flex items-center gap-2">
                  <CalendarDays size={18} className="text-[#00ff85]" />
                  <h2 className="text-lg font-semibold">All Events</h2>
                </div>

                <div className="mt-5 space-y-3">
                  {loading ? (
                    <p className="p-8 text-center text-sm text-slate-400">
                      Loading your events...
                    </p>
                  ) : data.events.length ? (
                    data.events.map((event) => (
                      <OrganizerEventCard
                        key={event.id}
                        event={event}
                        onCancel={setSelectedCancel}
                      />
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                      You have not created any events yet.
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-sm text-slate-400">
                  <span>
                    Page {data.page} of {data.page_count}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((value) => value - 1)}
                      className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= data.page_count}
                      onClick={() => setPage((value) => value + 1)}
                      className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </section>
          </div>
        </div>
      </main>

      {scannerOpen && (
        <div
          className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setScannerOpen(false)
          }
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00ff85]/30 bg-[#111a25] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                Select the Event to Scan the QR Code
              </h2>
              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            {scannerLoading ? (
              <p className="py-12 text-center text-sm text-slate-400">
                Loading your events...
              </p>
            ) : scannerEvents.length ? (
              <div className="mt-5 space-y-3">
                {scannerEvents.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() =>
                      navigate(`/my-events/scan/${event.id}`, { state: { event } })
                    }
                    className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-[#202b3b] p-3 text-left hover:border-[#00ff85]/50"
                  >
                    <img
                      src={event.main_banner}
                      alt=""
                      className="h-16 w-20 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate">{event.title}</strong>
                      <span className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
                        <span>
                          <CalendarDays size={12} className="mr-1 inline" />
                          {event.start_date}
                        </span>
                        <span>
                          <Clock3 size={12} className="mr-1 inline" />
                          {event.start_time?.slice(0, 5)}
                        </span>
                        <span>
                          <MapPin size={12} className="mr-1 inline" />
                          {event.venue_name}, {event.city}
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="shrink-0 text-[#00ff85]" size={18} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-slate-400">
                No upcoming or active events are available for scanning.
              </p>
            )}
          </div>
        </div>
      )}

      {selectedCancel && (
        <ConfirmModal
          type="approve"
          title="Cancel Event?"
          message={`Are you sure you want to cancel “${selectedCancel.title}”? Cancelled events cannot be edited or published.`}
          confirmLabel="Cancel event"
          loading={cancelling}
          onCancel={() => !cancelling && setSelectedCancel(null)}
          onConfirm={cancelEvent}
        />
      )}
    </>
  );
}