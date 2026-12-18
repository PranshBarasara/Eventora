import { AlertCircle, Lock } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "../../components/Navbar";
import { useAuth } from "../../features/auth/AuthContext";

export function LoginPage() {
  const { isAuthenticated, roles, login, sessionExpired, error, clearSessionExpired } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const fromPath = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (isAuthenticated) {
      if (roles.includes("ADMIN")) {
        navigate("/admin", { replace: true });
      } else if (roles.includes("ORGANIZER") || roles.includes("ORGANIZER_EMPLOYEE")) {
        navigate("/organizer", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    }
  }, [isAuthenticated, roles, navigate]);

  const handleSignIn = async () => {
    clearSessionExpired();
    await login(fromPath || "/organizer");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
        <div className="rounded-lg border border-slate-200 bg-white p-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-900 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Sign in to EVENTORA</h1>
          <p className="mt-1 text-sm text-slate-600">
            Organizers, staff members, and administrators authenticate securely through Keycloak OIDC.
          </p>

          {(sessionExpired || error) && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{error || "Your session has expired. Please sign in again."}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="mt-6 w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Continue with Keycloak SSO
          </button>

          <p className="mt-4 text-center text-xs text-slate-500">
            Customers do not need an account to discover events or purchase tickets.
          </p>
        </div>
      </main>
    </div>
  );
}
