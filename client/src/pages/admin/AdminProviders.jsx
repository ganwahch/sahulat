import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api, { errMsg } from "../../lib/api";

const API_ROOT = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000";

// Admin reviews pending provider applications: inspect documents, verify/reject.
export default function AdminProviders() {
  const [pending, setPending] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/providers/pending");
      setPending(data.providers);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };
  useEffect(() => { load(); }, []);

  const verify = async (id) => {
    setBusy(true);
    try { await api.patch(`/providers/${id}/verify`); toast.success("Provider verified"); load(); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const reject = async (id) => {
    const reason = prompt("Reason for rejection:");
    if (!reason) return;
    setBusy(true);
    try { await api.patch(`/providers/${id}/reject`, { reason }); toast.success("Provider rejected"); load(); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Pending provider applications</h1>
      {pending.length === 0 ? (
        <p className="text-muted">No pending applications. 🎉</p>
      ) : (
        <div className="stagger space-y-4">
          {pending.map((p) => (
            <div key={p._id} className="card-hover">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold">{p.businessName || p.user?.name}</h3>
                  <p className="text-sm text-muted">{p.user?.name} · {p.user?.email} · {p.user?.city}</p>
                  <p className="mt-1 text-sm">{p.bio}</p>
                  <p className="mt-1 text-sm text-muted">
                    Areas: {p.serviceAreas?.join(", ") || "—"} · Categories: {p.categories?.join(", ") || "—"}
                  </p>
                  <div className="mt-2 text-sm">
                    <span className="text-muted">Documents:</span>{" "}
                    {p.documents?.length ? p.documents.map((d, i) => (
                      <a key={i} className="mr-2 text-brand-blue" href={`${API_ROOT}${d.url}`} target="_blank" rel="noreferrer">{d.label}</a>
                    )) : "none"}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button className="btn-primary text-sm" disabled={busy} onClick={() => verify(p._id)}>Verify ✓</button>
                  <button className="btn-ghost text-sm text-red-600" disabled={busy} onClick={() => reject(p._id)}>Reject</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
