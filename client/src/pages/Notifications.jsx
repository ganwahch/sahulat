import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import api, { errMsg } from "../lib/api";

// Shows stored notifications with unread highlighting + mark-as-read.
export default function Notifications() {
  const [items, setItems] = useState([]);

  const load = async () => {
    try {
      const { data } = await api.get("/notifications");
      setItems(data.notifications);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try { await api.patch(`/notifications/${id}/read`); load(); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const markAll = async () => {
    try { await api.patch("/notifications/read-all"); load(); toast.success("All marked read"); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <button className="btn-ghost text-sm" onClick={markAll}>Mark all read</button>
      </div>

      {items.length === 0 ? (
        <p className="text-muted">No notifications yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n._id} className={`card flex items-start justify-between ${n.read ? "" : "border-l-4 border-l-brand-blue"}`}>
              <div>
                <p className="font-medium">{n.title}</p>
                <p className="text-sm text-muted">{n.message}</p>
                <p className="mt-1 text-xs text-muted">{new Date(n.createdAt).toLocaleString()}</p>
                {n.booking && <Link to={`/bookings/${n.booking}`} className="text-xs text-brand-blue">View booking</Link>}
              </div>
              {!n.read && (
                <button className="text-xs text-brand-blue" onClick={() => markRead(n._id)}>Mark read</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
