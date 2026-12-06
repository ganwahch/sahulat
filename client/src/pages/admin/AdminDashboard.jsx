import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api, { errMsg } from "../../lib/api";

// Small stat card.
const Stat = ({ label, value, accent }) => (
  <div className="card-hover">
    <p className="text-sm text-muted">{label}</p>
    <p className={`text-2xl font-bold ${accent || ""}`}>{value}</p>
  </div>
);

// A simple horizontal bar row for breakdowns (no chart library needed).
// `grow` controls whether the fill animates from 0 to its target width.
const Bar = ({ label, value, max, grow }) => (
  <div className="mb-2">
    <div className="mb-1 flex justify-between text-sm">
      <span className="capitalize">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
    <div className="h-2 w-full rounded-full surface-sunken">
      <div
        className="h-2 rounded-full bg-gradient-to-r from-brand-green to-brand-blue transition-all duration-700 ease-out"
        style={{ width: grow ? `${max ? (value / max) * 100 : 0}%` : "0%" }}
      />
    </div>
  </div>
);

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  const [grow, setGrow] = useState(false); // flips true after load to animate bars

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/dashboard");
        setD(data.dashboard);
        // next tick: let bars animate from 0 to their real width
        setTimeout(() => setGrow(true), 80);
      } catch (err) {
        toast.error(errMsg(err));
      }
    })();
  }, []);

  if (!d) return <p className="text-muted">Loading dashboard...</p>;

  const statusMax = Math.max(1, ...Object.values(d.bookingsByStatus));
  const catMax = Math.max(1, ...Object.values(d.bookingsByCategory));

  // Download the bookings report as CSV (auth header required, so fetch as a
  // blob via axios, then trigger a browser download).
  const exportCsv = async () => {
    try {
      const res = await api.get("/admin/bookings.csv", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sahulat-bookings.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div className="animate-fadeIn space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Admin dashboard</h1>
        <button className="btn-ghost text-sm" onClick={exportCsv}>⬇️ Export bookings CSV</button>
      </div>

      <div className="stagger grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Revenue (simulated)" value={`PKR ${d.revenue}`} accent="text-brand-green" />
        <Stat label="Total bookings" value={d.totalBookings} />
        <Stat label="Customers" value={d.totalCustomers} />
        <Stat label="Providers" value={d.totalProviders} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold">Bookings by status</h2>
          {Object.entries(d.bookingsByStatus).map(([k, v]) => <Bar key={k} label={k} value={v} max={statusMax} grow={grow} />)}
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">Bookings by category</h2>
          {Object.entries(d.bookingsByCategory).map(([k, v]) => <Bar key={k} label={k} value={v} max={catMax} grow={grow} />)}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Top areas</h2>
        {d.bookingsByArea.length === 0 ? (
          <p className="text-sm text-muted">No data.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {d.bookingsByArea.map((a) => (
              <li key={a.area} className="flex justify-between rounded-lg surface-sunken px-3 py-2 text-sm">
                <span>{a.area}</span><span className="font-medium">{a.count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {d.pendingProviderApplications > 0 && (
        <div className="card bg-amber-50">
          <p className="text-sm">
            ⚠️ <span className="font-semibold">{d.pendingProviderApplications}</span> provider application(s) awaiting review.
          </p>
        </div>
      )}
    </div>
  );
}
