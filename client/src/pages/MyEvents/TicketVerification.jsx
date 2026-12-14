import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  Ticket,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import Header from "../../components/home/Header";
import Sidebar from "../../components/layout/profile/OrganizerProfile";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { ticketVerificationApi } from "../../services/ticketVerification";

const statusText = {
  VALID: "Valid ticket",
  ALREADY_CHECKED_IN: "Already checked in",
  CANCELLED: "Cancelled ticket",
  PAYMENT_PENDING: "Payment not confirmed",
  INVALID: "Invalid ticket",
};

export default function TicketVerification() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [verification, setVerification] = useState(state?.verification);
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const ticket = verification?.ticket;
  const status = verification?.verification_status || "INVALID";
  const valid = status === "VALID";

  const decision = async (type) => {
    if (!ticket) return;
    setLoading(true);
    setError("");
    try {
      const response =
        type === "approve"
          ? await ticketVerificationApi.approve(eventId, ticket.id)
          : await ticketVerificationApi.reject(eventId, ticket.id);
      if (type === "approve") setVerification(response.data);
      setMessage(response.data.detail || "Entry decision recorded.");
      setConfirm("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
          "Unable to process this decision."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#0d1420] px-4 pb-16 pt-24 text-white sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[210px_1fr]">
          <Sidebar />

          <section className="min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/my-events/scan/${eventId}`)}
              className="mb-5 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-[#00ff85]"
            >
              <ArrowLeft size={16} /> Back to scanner
            </button>

            <div className="rounded-2xl border border-[#00ff85]/25 bg-[#111a25] p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3">
                  <Ticket className="text-[#00ff85]" size={32} />
                  <h1 className="text-2xl font-semibold">Ticket Verification</h1>
                </div>

                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm ${
                    valid
                      ? "border-[#00ff85]/50 text-[#00ff85]"
                      : "border-red-400/50 text-red-300"
                  }`}
                >
                  {valid ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {statusText[status] || status}
                </span>
              </div>

              {ticket ? (
                <>
                  <div className="mt-5 flex flex-wrap items-center gap-5 border-b border-white/10 pb-5">
                    <img
                      src={ticket.event_image}
                      alt=""
                      className="h-28 w-40 rounded-xl object-cover"
                    />
                    <div>
                      <h2 className="text-2xl font-semibold">
                        {ticket.event_name}
                      </h2>
                      <p className="mt-2 text-sm text-slate-400">
                        <CalendarDays size={14} className="mr-1 inline" />
                        {ticket.event_date}
                        <Clock3 size={14} className="ml-3 mr-1 inline" />
                        {ticket.event_time?.slice(0, 5)}
                      </p>
                      <p className="mt-2 text-sm text-slate-400">
                        <MapPin size={14} className="mr-1 inline" />
                        {ticket.location}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 divide-y divide-white/10">
                    {[
                      ["Attendee", ticket.customer_name, UserRound],
                      ["Ticket ID", ticket.id, Ticket],
                      ["Ticket Type", ticket.ticket_type, Ticket],
                      [
                        "Booking Status",
                        ticket.status === "VALID" || ticket.status === "USED"
                          ? "Paid"
                          : ticket.status,
                        CheckCircle2,
                      ],
                      [
                        "Check-in Status",
                        ticket.status === "USED"
                          ? "Checked In"
                          : "Not Checked In",
                        CheckCircle2,
                      ],
                    ].map(([label, value, Icon]) => (
                      <div
                        key={label}
                        className="grid grid-cols-[1fr_1.5fr] items-center gap-4 py-3 text-sm"
                      >
                        <span className="flex items-center gap-2 text-slate-400">
                          <Icon size={17} />
                          {label}
                        </span>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="py-16 text-center text-slate-400">
                  No ticket verification data was found. Scan a ticket again.
                </p>
              )}

              {message && (
                <p className="mt-5 rounded-lg border border-[#00ff85]/30 bg-[#00ff85]/10 p-3 text-sm text-[#00ff85]">
                  {message}
                </p>
              )}

              {error && (
                <p className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
                  {error}
                </p>
              )}

              <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  disabled={!valid || loading}
                  onClick={() => setConfirm("approve")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#00ff85] px-4 py-3 font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check size={19} /> Approve Entry
                </button>
                <button
                  type="button"
                  disabled={!ticket || loading}
                  onClick={() => setConfirm("reject")}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-400/50 px-4 py-3 text-red-200 disabled:opacity-40"
                >
                  <X size={19} /> Reject Entry
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      {confirm && (
        <ConfirmModal
          type={confirm === "approve" ? "approve" : "delete"}
          title={confirm === "approve" ? "Approve Entry?" : "Reject Entry?"}
          message={
            confirm === "approve"
              ? "Mark this paid ticket as checked in? This cannot be undone."
              : "Reject entry for this scan? The ticket will remain unchanged."
          }
          confirmLabel={confirm === "approve" ? "Approve entry" : "Reject entry"}
          loading={loading}
          onCancel={() => !loading && setConfirm("")}
          onConfirm={() => decision(confirm)}
        />
      )}
    </>
  );
}