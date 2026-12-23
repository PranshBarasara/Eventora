import { AlertCircle, Lock, Ticket, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "../../components/Navbar";
import { useAuth } from "../../features/auth/AuthContext";

export function LoginPage() {
  const {
    isAuthenticated,
    roles,
    login,
    sessionExpired,
    error,
    clearSessionExpired
  } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const fromPath = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (isAuthenticated) {
      if (roles.includes("ADMIN")) {
        navigate("/admin", { replace: true });
      } else if (
        roles.includes("ORGANIZER") ||
        roles.includes("ORGANIZER_EMPLOYEE")
      ) {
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

          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Ticket className="h-6 w-6" />
          </div>

          <div className="mt-5 flex items-center gap-2 text-indigo-600">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Your Event Journey Starts Here
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold text-slate-900">
            Welcome to Eventora!
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Sign in to manage your events, organize experiences and
            bring people together. Your next great event starts here.
          </p>

          {(sessionExpired || error) && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {error || "Your session has expired. Please sign in again."}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="mt-6 w-full rounded-md bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <span className="inline-flex items-center justify-center gap-2">
              <Lock className="h-4 w-4" />
              Sign In to Eventora
            </span>
          </button>

          <div className="mt-6 rounded-md bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-900">
              What can you do with Eventora?
            </h2>

            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>✓ Discover exciting events and experiences.</li>
              <li>✓ Organize and manage your own events.</li>
              <li>✓ Manage bookings and event activities.</li>
              <li>✓ Bring your community together.</li>
            </ul>
          </div>

          <p className="mt-5 text-center text-xs text-slate-500">
            Looking for events? You can explore published events
            without signing in.
          </p>
        </div>
      </main>
    </div>
  );
}