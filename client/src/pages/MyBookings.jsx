import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import api, { errMsg } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import { ensureSocket } from "../lib/socket";

const STATUSES = ["", "Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];

// Customer's list of their own bookings, with a status filter + search.
export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const { token } = useSelector((s) => s.auth);

  const load = async () => {
    try {
      const params = {};
      if (status) params.status = status;
      if (q) params.q = q;
      const { data } = await api.get("/bookings", { params });
      setBookings(data.bookings);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status, q]);

  // Real-time: refresh the list when any of my bookings changes status/payment.
  useEffect(() => {
    if (!token) return;
    const socket = ensureSocket(token);
    if (!socket) return;
    const onUpdate = () => load();
    socket.on("booking:updated", onUpdate);
    return () => socket.off("booking:updated", onUpdate);
    /* eslint-disable-next-line */
  }, [token, status, q]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My bookings</h1>

      <div className="mb-4 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search tracking #..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
        </select>
      </div>

      {bookings.length === 0 ? (
        <p className="text-muted">No bookings yet. <Link to="/" className="text-brand-blue">Browse services</Link>.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line surface">
          <table className="w-full text-sm">
            <thead className="surface-sunken text-left text-muted">
              <tr>
                <th className="p-3">Tracking #</th>
                <th className="p-3">Service</th>
                <th className="p-3">Area</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Payment</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id} className="border-t border-line">
                  <td className="p-3 font-mono text-xs">{b.trackingNumber}</td>
                  <td className="p-3">{b.service?.title}</td>
                  <td className="p-3">{b.area}</td>
                  <td className="p-3">PKR {b.amount}</td>
                  <td className="p-3"><StatusBadge status={b.status} /></td>
                  <td className="p-3"><StatusBadge status={b.paymentStatus} /></td>
                  <td className="p-3"><Link to={`/bookings/${b._id}`} className="text-brand-blue">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
