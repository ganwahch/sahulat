import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import api, { errMsg } from "../lib/api";
import toast from "react-hot-toast";

const CATEGORIES = ["", "home", "health", "bills", "tutoring"];

// Landing page: catalogue of services with category + search filters.
export default function Services() {
  const { user } = useSelector((s) => s.auth);
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category) params.category = category;
      if (q) params.q = q;
      const { data } = await api.get("/services", { params });
      setServices(data.services);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  // Reload when filters change.
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [category, q]);

  return (
    <div className="animate-fadeIn">
      {/* Hero banner */}
      {/* Hero */}
      <div
        className="relative mb-6 overflow-hidden rounded-3xl p-7 text-white shadow-lg animate-scaleIn sm:p-10"
        style={{
          backgroundImage:
            "radial-gradient(600px 240px at 100% 0%, rgba(255,255,255,0.18), transparent 60%), linear-gradient(135deg, #15803d 0%, #16a34a 42%, #2563eb 100%)",
        }}
      >
        {/* decorative brand dots */}
        <div className="pointer-events-none absolute -right-6 -top-6 flex gap-2 opacity-30">
          <span className="h-24 w-24 rounded-full bg-white/40 blur-xl" />
          <span className="h-16 w-16 rounded-full bg-white/30 blur-lg" />
        </div>
        <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-white" /> one app for everyday services
        </p>
        <h1 className="max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">
          Everyday services, one tap away
        </h1>
        <p className="mt-2 max-w-lg text-sm text-white/90 sm:text-base">
          Book trusted home &amp; health services in your area — track every job live, pay from your wallet.
        </p>
      </div>

      {/* Category quick-filters + search */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => {
          const active = category === c;
          return (
            <button
              key={c || "all"}
              onClick={() => setCategory(c)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition-all ${
                active
                  ? "bg-brand-blue text-white shadow-sm"
                  : "chip hover:-translate-y-0.5"
              }`}
            >
              {c || "All"}
            </button>
          );
        })}
        <input
          className="input ml-auto max-w-xs"
          placeholder="🔍  Search services..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card space-y-3">
              <div className="skeleton h-4 w-16" />
              <div className="skeleton h-5 w-3/4" />
              <div className="skeleton h-10 w-full" />
              <div className="skeleton h-8 w-24" />
            </div>
          ))}
        </div>
      ) : services.length === 0 ? (
        <p className="text-muted">No services found.</p>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s._id} className="card-hover flex flex-col">
              <span className="mb-1 inline-block w-fit rounded-full surface-sunken px-2 py-0.5 text-xs capitalize text-muted">
                {s.category}
              </span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="mb-3 flex-1 text-sm text-muted">{s.description}</p>
              <div className="flex items-center justify-between">
                <span className="font-bold text-brand-green">PKR {s.basePrice}</span>
                {user?.role === "customer" ? (
                  <Link to={`/book/${s._id}`} className="btn-primary py-1.5 text-sm">Book now</Link>
                ) : (
                  <span className="text-xs text-muted">Login as customer to book</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
