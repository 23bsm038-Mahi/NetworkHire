import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

export function ProtectedRoute({ roles }) {
  const session = useSelector((state) => state.auth);
  if (session.status === "loading") return <div className="surface rounded-lg p-5">Loading session...</div>;
  if (!session.user) return <Navigate to="/auth" replace />;
  if (roles && !roles.includes(session.user?.role)) return <Navigate to="/feed" replace />;
  return <Outlet />;
}
