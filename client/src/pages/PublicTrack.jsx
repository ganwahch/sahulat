import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api, { errMsg } from "../lib/api";
import StatusBadge from "../components/StatusBadge";

// PUBLIC page (no login) reached by the receipt's QR link: /track/SH-2026-0001.
// Shows only limited, safe info.
export default function PublicTrack() {
  const { trackingNumber } = useParams();
  const [input, setInput] = useState(trackingNumber || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const lookup = async (tn) => {
    setError(""); setData(null);
    try {
      const res = await api.get(`/track/${tn}`);
      setData(res.data.tracking);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  useEffect(() => { if (trackingNumber) lookup(trackingNumber); }, [trackingNumber]);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-1 text-2xl font-bold">Track a booking</h1>
      <p className="mb-4 text-sm text-muted">Enter a tracking number to see live status.</p>

      <div className="mb-4 flex gap-2">
        <input className="input" placeholder="SH-2026-0001" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-primary" onClick={() => lookup(input.trim())}>Track</button>
      </div>

      {error && <p className="text-red-600">{error}</p>}

      {data && (
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-sm text-muted">{data.trackingNumber}</p>
              <h2 className="text-lg font-semibold">{data.service}</h2>
              <p className="text-sm capitalize text-muted">{data.category} · {data.area}</p>
            </div>
            <StatusBadge status={data.status} />
          </div>
          <ol className="relative border-l border-line pl-4">
            {data.timeline.map((t, i) => (
              <li key={i} className="mb-3 last:mb-0">
                <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-brand-green" />
                <p className="font-medium">{t.status}</p>
                <p className="text-xs text-muted">{new Date(t.at).toLocaleString()}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
