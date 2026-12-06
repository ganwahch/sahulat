import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loadUser } from "./features/auth/authSlice";
import { ensureSocket, disconnectSocket } from "./lib/socket";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Services from "./pages/Services";
import NewBooking from "./pages/NewBooking";
import MyBookings from "./pages/MyBookings";
import BookingDetail from "./pages/BookingDetail";
import Notifications from "./pages/Notifications";
import PublicTrack from "./pages/PublicTrack";
import ProviderApply from "./pages/provider/ProviderApply";
import ProviderJobs from "./pages/provider/ProviderJobs";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProviders from "./pages/admin/AdminProviders";

export default function App() {
  const dispatch = useDispatch();
  const { token } = useSelector((s) => s.auth);

  // On first load (or after login), restore the user profile AND open the
  // real-time socket connection. Disconnect when the token goes away (logout).
  useEffect(() => {
    if (token) {
      dispatch(loadUser());
      ensureSocket(token);
    } else {
      disconnectSocket();
    }
  }, [token, dispatch]);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/track" element={<PublicTrack />} />
          <Route path="/track/:trackingNumber" element={<PublicTrack />} />

          {/* Any logged-in user */}
          <Route path="/" element={<ProtectedRoute><Services /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/bookings/:id" element={<ProtectedRoute><BookingDetail /></ProtectedRoute>} />

          {/* Customer */}
          <Route path="/book/:serviceId" element={<ProtectedRoute roles={["customer"]}><NewBooking /></ProtectedRoute>} />
          <Route path="/my-bookings" element={<ProtectedRoute roles={["customer"]}><MyBookings /></ProtectedRoute>} />

          {/* Provider */}
          <Route path="/provider/apply" element={<ProtectedRoute roles={["provider"]}><ProviderApply /></ProtectedRoute>} />
          <Route path="/provider/jobs" element={<ProtectedRoute roles={["provider"]}><ProviderJobs /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/providers" element={<ProtectedRoute roles={["admin"]}><AdminProviders /></ProtectedRoute>} />
        </Routes>
      </main>
    </>
  );
}
