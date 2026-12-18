import { Building2, Users } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { useAuth } from "../../features/auth/AuthContext";

export function OrganizerDashboardPage() {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-slate-900">Organizer Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Authenticated as {profile?.fullName} ({profile?.email})
          </p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Identity &amp; Scoping
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Status</dt>
                <dd className="font-medium text-emerald-700">{profile?.status}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Roles</dt>
                <dd className="font-medium text-slate-900">{profile?.roles.join(", ")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Organizer Scope ID</dt>
                <dd className="font-mono text-xs text-slate-700">{profile?.organizerId}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              Effective Permissions
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {profile?.permissions.map((perm) => (
                <li
                  key={perm}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {perm}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
