import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import api, { errMsg } from "../../lib/api";
import StatusBadge from "../../components/StatusBadge";
import { ensureSocket } from "../../lib/socket";

const STATUSES = ["", "Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];

// Provider's list of jobs assigned to them (scoped by the backend).
export default function ProviderJobs() {
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState("");
  const { token } = useSelector((s) => s.auth);

  const load = async () => {
    try {
      const params = status ? { status } : {};
      const { data } = await api.get("/bookings", { params });
      setJobs(data.bookings);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status]);

  // Real-time: a new job alert or any status change refreshes the list live.
  useEffect(() => {
    if (!token) return;
    const socket = ensureSocket(token);
    if (!socket) return;
    const onNewJob = (job) => { toast.success(`🆕 New job: ${job.trackingNumber}`); load(); };
    const onUpdate = () => load();
    socket.on("job:new", onNewJob);
    socket.on("booking:updated", onUpdate);
    return () => { socket.off("job:new", onNewJob); socket.off("booking:updated", onUpdate); };
    /* eslint-disable-next-line */
  }, [token, status]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My jobs</h1>
      <div className="mb-4">
        <select className="input max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
        </select>
      </div>

      {jobs.length === 0 ? (
        <p className="text-muted">No jobs assigned yet.</p>
      ) : (
        <div className="stagger grid gap-3 sm:grid-cols-2">
          {jobs.map((b) => (
            <div key={b._id} className="card-hover">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-xs text-muted">{b.trackingNumber}</p>
                  <h3 className="font-semibold">{b.service?.title}</h3>
                  <p className="text-sm text-muted">{b.area} · PKR {b.amount}</p>
                  <p className="text-sm text-muted">Customer: {b.customer?.name}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <Link to={`/bookings/${b._id}`} className="btn-blue mt-3 w-full text-sm">Manage job</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
