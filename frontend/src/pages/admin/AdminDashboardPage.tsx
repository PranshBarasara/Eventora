import { Shield } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { useAuth } from "../../features/auth/AuthContext";

export function AdminDashboardPage() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as {profile?.fullName} ({profile?.email})
          </p>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Shield className="h-4 w-4 text-indigo-600" />
            Administrator Access Verified
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Role-based access control is active. Organizer and customer accounts cannot access this portal.
          </p>
        </div>
      </main>
    </div>
  );
}
