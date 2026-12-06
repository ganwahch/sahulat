import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { logout } from "../features/auth/authSlice";
import { getStoredTheme, toggleTheme } from "../lib/theme";
import { ensureSocket } from "../lib/socket";
import api from "../lib/api";

// Top navigation bar. Links shown depend on the user's role.
// Also polls the unread notification count every 20s (a lightweight stand-in
// for the real-time Socket.IO badge, which is out of scope for this build).
export default function Navbar() {
  const { user, token } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [theme, setTheme] = useState(getStoredTheme());

  useEffect(() => {
    if (!token) return;
    let active = true;
    const fetchCount = async () => {
      try {
        const { data } = await api.get("/notifications/unread-count");
        if (active) setUnread(data.count);
      } catch {
        /* ignore */
      }
    };
    fetchCount();
    const id = setInterval(fetchCount, 20000); // fallback poll
    return () => { active = false; clearInterval(id); };
  }, [token]);

  // Real-time: when a new notification arrives over the socket, bump the badge
  // instantly and show a toast — no waiting for the poll.
  useEffect(() => {
    if (!token) return;
    const socket = ensureSocket(token);
    if (!socket) return;
    const onNew = (n) => {
      setUnread((u) => u + 1);
      toast(`🔔 ${n.title}`, { icon: "🔔" });
    };
    socket.on("notification:new", onNew);
    return () => socket.off("notification:new", onNew);
  }, [token]);

  const onLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  // Active link gets the brand color + a soft pill; others are muted.
  const linkCls = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "text-brand-blue surface-sunken"
        : "text-muted hover:text-strong"
    }`;

  return (
    <nav
      className="sticky top-0 z-20 border-b backdrop-blur-md"
      style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--surface) 80%, transparent)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="group flex items-center gap-2">
          <span className="flex gap-1">
            <span className="h-4 w-4 rounded-full bg-brand-green transition-transform duration-300 group-hover:scale-110" />
            <span className="h-4 w-4 rounded-full bg-brand-blue transition-transform duration-300 group-hover:scale-110 group-hover:-translate-x-1" />
          </span>
          <span className="text-lg font-extrabold text-gradient">Sahulat</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          {token && (
            <>
              <NavLink to="/" end className={linkCls}>Services</NavLink>
              {user?.role === "customer" && <NavLink to="/my-bookings" className={linkCls}>My Bookings</NavLink>}
              {user?.role === "provider" && (
                <>
                  <NavLink to="/provider/jobs" className={linkCls}>My Jobs</NavLink>
                  <NavLink to="/provider/apply" className={linkCls}>Verification</NavLink>
                </>
              )}
              {user?.role === "admin" && (
                <>
                  <NavLink to="/admin" end className={linkCls}>Dashboard</NavLink>
                  <NavLink to="/admin/providers" className={linkCls}>Providers</NavLink>
                </>
              )}

              <Link to="/notifications" className="relative ml-1 rounded-lg p-1.5 transition-transform hover:scale-110">
                <span className="text-xl">🔔</span>
                {unread > 0 && (
                  <>
                    <span className="absolute right-0 top-0 h-4 w-4 animate-pingSoft rounded-full bg-red-400" />
                    <span className="absolute right-0 top-0 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow">
                      {unread}
                    </span>
                  </>
                )}
              </Link>
            </>
          )}

          {/* Theme toggle (sun / moon) */}
          <button
            onClick={() => setTheme(toggleTheme())}
            className="btn-ghost px-2 py-1.5"
            title={theme === "dark" ? "Switch to light" : "Switch to dark"}
            aria-label="Toggle theme"
          >
            <span className="text-base">{theme === "dark" ? "☀️" : "🌙"}</span>
          </button>

          {token ? (
            <div className="ml-1 flex items-center gap-2">
              <span className="hidden text-sm text-muted md:inline">
                {user?.name} · <span className="capitalize">{user?.role}</span>
              </span>
              <button onClick={onLogout} className="btn-ghost py-1.5">Logout</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" className="btn-ghost py-1.5">Login</Link>
              <Link to="/register" className="btn-primary py-1.5">Sign up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
