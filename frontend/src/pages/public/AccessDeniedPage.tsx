import { ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { Navbar } from "../../components/Navbar";

export function AccessDeniedPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
        <div className="rounded-lg border border-slate-200 bg-white p-8 w-full">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            You do not have the required permissions to view this resource.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
