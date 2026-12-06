import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";

// Guards routes. If not logged in -> redirect to /login.
// If "roles" is given and the user's role isn't in it -> redirect home.
export default function ProtectedRoute({ children, roles }) {
  const { token, user } = useSelector((s) => s.auth);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // user may still be loading right after refresh; allow render until known.
  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
