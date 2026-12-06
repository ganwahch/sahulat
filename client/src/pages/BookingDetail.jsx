import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import toast from "react-hot-toast";
import api, { errMsg } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import { setWalletBalance } from "../features/auth/authSlice";
import { ensureSocket } from "../lib/socket";
import { QRCodeSVG } from "qrcode.react";

// Mirror of the server state machine, used only to render the right buttons.
// The server re-validates every transition, so this is just for UX.
const NEXT = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way", "Cancelled"],
  "On the way": ["In Progress", "Cancelled"],
  "In Progress": ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

export default function BookingDetail() {
  const { id } = useParams();
  const { user, token } = useSelector((s) => s.auth);
  const dispatch = useDispatch();

  const [booking, setBooking] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  // Keep ONE idempotency key per booking view, so a retried payment reuses it
  // and never double-charges.
  const idemKey = useRef(`pay-${id}-${Date.now()}`);

  const load = async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
      if (data.booking.paymentStatus === "paid") {
        const r = await api.get(`/bookings/${id}/receipt`);
        setReceipt(r.data.receipt);
      }
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  // Real-time: reload this booking the moment its status/payment changes
  // (e.g. the provider advances it from another device).
  useEffect(() => {
    if (!token) return;
    const socket = ensureSocket(token);
    if (!socket) return;
    const onUpdate = (data) => {
      if (data.bookingId === id) {
        toast(`Status: ${data.status}`, { icon: "🔄" });
        load();
      }
    };
    socket.on("booking:updated", onUpdate);
    return () => socket.off("booking:updated", onUpdate);
    /* eslint-disable-next-line */
  }, [id, token]);

  const changeStatus = async (status) => {
    setBusy(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(`Status updated to ${status}`);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/bookings/${id}/pay`, { idempotencyKey: idemKey.current });
      if (data.idempotent) toast("Already paid (safe retry).");
      else toast.success("Payment successful!");
      if (typeof data.walletBalance === "number") dispatch(setWalletBalance(data.walletBalance));
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async () => {
    setBusy(true);
    try {
      await api.post(`/bookings/${id}/review`, { rating: Number(rating), comment });
      toast.success("Thanks for your review!");
      setComment("");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (!booking) return <p className="text-muted">Loading booking...</p>;

  const isCustomer = user?.role === "customer";
  const isProviderOrAdmin = user?.role === "provider" || user?.role === "admin";
  const allowedNext = NEXT[booking.status] || [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Header */}
      <div className="card">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-sm text-muted">{booking.trackingNumber}</p>
            <h1 className="text-xl font-bold">{booking.service?.title}</h1>
            <p className="text-sm text-muted capitalize">{booking.category} · {booking.area}</p>
          </div>
          <StatusBadge status={booking.status} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <p><span className="text-muted">Amount:</span> PKR {booking.amount}</p>
          <p><span className="text-muted">Payment:</span> <StatusBadge status={booking.paymentStatus} /></p>
          <p><span className="text-muted">Customer:</span> {booking.customer?.name}</p>
          <p><span className="text-muted">Provider:</span> {booking.provider?.name || "—"}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="card">
        <h2 className="mb-3 font-semibold">Actions</h2>
        <div className="flex flex-wrap gap-2">
          {/* Provider/Admin: advance the lifecycle */}
          {isProviderOrAdmin && allowedNext.filter((s) => s !== "Cancelled").map((s) => (
            <button key={s} className="btn-blue text-sm" disabled={busy} onClick={() => changeStatus(s)}>
              Mark "{s}"
            </button>
          ))}
          {/* Customer: cancel while allowed */}
          {isCustomer && allowedNext.includes("Cancelled") && (
            <button className="btn-ghost text-sm text-red-600" disabled={busy} onClick={() => changeStatus("Cancelled")}>
              Cancel booking
            </button>
          )}
          {/* Anyone with cancel rights (provider/admin) */}
          {isProviderOrAdmin && allowedNext.includes("Cancelled") && (
            <button className="btn-ghost text-sm text-red-600" disabled={busy} onClick={() => changeStatus("Cancelled")}>
              Cancel
            </button>
          )}
          {/* Customer: pay from wallet */}
          {isCustomer && booking.paymentStatus === "unpaid" && booking.status !== "Cancelled" && (
            <button className="btn-primary text-sm" disabled={busy} onClick={pay}>
              Pay PKR {booking.amount} from wallet
            </button>
          )}
          {allowedNext.length === 0 && booking.paymentStatus === "paid" && (
            <p className="text-sm text-muted">No further actions.</p>
          )}
        </div>
      </div>

      {/* Status timeline (immutable history) */}
      <div className="card">
        <h2 className="mb-3 font-semibold">Status history</h2>
        <ol className="relative border-l border-line pl-4">
          {booking.statusHistory.map((h, i) => (
            <li key={i} className="mb-4 last:mb-0">
              <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-brand-green" />
              <p className="font-medium">{h.status}</p>
              {h.note && <p className="text-sm text-muted">{h.note}</p>}
              <p className="text-xs text-muted">{new Date(h.at).toLocaleString()}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Receipt (if paid) */}
      {receipt && (
        <div className="card">
          <h2 className="mb-3 font-semibold">Receipt</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <p><span className="text-muted">Receipt #:</span> {receipt.receiptNo}</p>
            <p><span className="text-muted">Amount:</span> PKR {receipt.amount}</p>
            <p><span className="text-muted">Method:</span> {receipt.method}</p>
            <p><span className="text-muted">Paid at:</span> {new Date(receipt.paidAt).toLocaleString()}</p>
          </div>
          {/* QR-code stretch goal: scanning it opens the public tracking page. */}
          <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
            <div className="rounded-lg bg-white p-2">
              <QRCodeSVG
                value={`${window.location.origin}/track/${booking.trackingNumber}`}
                size={96}
                level="M"
              />
            </div>
            <div className="text-sm">
              <p className="font-medium">Scan to track</p>
              <p className="text-muted">Opens the public status page — no login needed.</p>
              <a
                className="mt-1 inline-block text-brand-blue"
                href={`/track/${booking.trackingNumber}`}
                target="_blank"
                rel="noreferrer"
              >
                🔗 Open tracking link
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Review (customer, completed booking) */}
      {isCustomer && booking.status === "Completed" && (
        <div className="card">
          <h2 className="mb-3 font-semibold">Leave a review</h2>
          <div className="flex items-center gap-3">
            <select className="input max-w-[100px]" value={rating} onChange={(e) => setRating(e.target.value)}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
            <input className="input flex-1" placeholder="Optional comment" value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn-primary text-sm" disabled={busy} onClick={submitReview}>Submit</button>
          </div>
        </div>
      )}
    </div>
  );
}
