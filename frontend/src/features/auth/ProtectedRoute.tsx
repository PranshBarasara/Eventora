import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "../../types/auth";
import { useAuth } from "./AuthContext";

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isLoading, isAuthenticated, hasAnyRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-600">Verifying session...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!hasAnyRole(allowedRoles)) {
    return <Navigate to="/access-denied" replace />;
  }

  return <Outlet />;
}
