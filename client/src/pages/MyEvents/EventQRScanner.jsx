import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, QrCode, Square } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

import Header from "../../components/home/Header";
import Sidebar from "../../components/layout/profile/OrganizerProfile";
import { eventsApi } from "../../services/events";
import { ticketVerificationApi } from "../../services/ticketVerification";

export default function EventQRScanner() {
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [event, setEvent] = useState(location.state?.event || null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [manualPayload, setManualPayload] = useState("");
  const scannerRef = useRef(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (event) return undefined;
    eventsApi
      .organizerEvent(eventId)
      .then(({ data }) => setEvent(data.event))
      .catch(() => setError("Unable to load this event."));
    return undefined;
  }, [event, eventId]);

  const stop = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        /* camera may already be stopped */
      }
      scannerRef.current.clear();
      scannerRef.current = null;
    }
    setRunning(false);
  };

  const verify = async (payload) => {
    if (handledRef.current) return;
    handledRef.current = true;
    await stop();
    try {
      const { data } = await ticketVerificationApi.verify(eventId, { payload });
      navigate(`/my-events/verify/${eventId}`, { state: { event, verification: data } });
    } catch (requestError) {
      handledRef.current = false;
      setError(
        requestError.response?.data?.detail ||
          "This QR code could not be verified for the selected event."
      );
    }
  };

  const start = async () => {
    setError("");
    handledRef.current = false;
    const scanner = new Html5Qrcode("eventora-qr-reader");
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 260, height: 260 } },
        (decoded) => verify(decoded),
        () => {}
      );
      setRunning(true);
    } catch {
      scannerRef.current = null;
      setError(
        "Camera access was denied or no camera is available. You can paste the QR value below instead."
      );
    }
  };

  useEffect(() => () => {
    stop();
  }, []);

  return (
    <>
    
      <Header />
      <main className="min-h-screen bg-[#0d1420] px-4 pb-16 pt-24 text-white sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[210px_1fr]">
          <Sidebar />
          <section className="min-w-0">
            <button
              type="button"
              onClick={() => navigate("/my-events")}
              className="mb-5 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-[#00ff85]"
            >
              <ArrowLeft size={16} /> Back to My Events
            </button>
            <div className="rounded-2xl border border-[#00ff85]/25 bg-[#111a25] p-6">
              <div className="flex items-center gap-3">
                <QrCode className="text-[#00ff85]" />
                <div>
                  <h1 className="text-2xl font-semibold">Scan Ticket QR Code</h1>
                  <p className="text-sm text-slate-400">{event?.title || "Selected event"}</p>
                </div>
              </div>
              <div
                id="eventora-qr-reader"
                className="mx-auto mt-6 min-h-64 max-w-lg overflow-hidden rounded-xl border border-white/10 bg-black"
              />
              {error && (
                <p className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
                  {error}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                {running ? (
                  <button
                    type="button"
                    onClick={stop}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-400/40 px-4 py-2 text-red-200"
                  >
                    <Square size={16} /> Stop scanning
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={start}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#00ff85] px-4 py-2 font-semibold text-black"
                  >
                    <Camera size={16} /> Start camera
                  </button>
                )}
              </div>
              <div className="mt-6 border-t border-white/10 pt-5">
                <label className="text-sm text-slate-300" htmlFor="manual-qr">
                  Camera unavailable? Paste the QR value
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="manual-qr"
                    value={manualPayload}
                    onChange={(input) => setManualPayload(input.target.value)}
                    placeholder="Ticket verification URL or token"
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d1420] px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={!manualPayload.trim()}
                    onClick={() => verify(manualPayload.trim())}
                    className="rounded-lg border border-[#00ff85]/40 px-4 py-2 text-sm text-[#00ff85] disabled:opacity-40"
                  >
                    Verify
                  </button>
                </div>
              </div>
              <p className="mt-5 inline-flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 size={14} /> Verification is performed securely by the server.
              </p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}