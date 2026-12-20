import { Calendar, ShieldCheck, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { Navbar } from "../../components/Navbar";

export function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-lg border border-slate-200 bg-white p-8 sm:p-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              Event Management &amp; Ticketing Platform
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Find your next unforgettable experience.
            </h1>
            <p className="mt-3 text-base text-slate-600">
              Browse events from verified organizers and book your tickets in just a few
              clicks, with no account needed. Event organizers and their teams manage
              everything from one secure portal.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Organizer &amp; Admin Portal
              </Link>
              <a
                href="#how-it-works"
                className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                How EVENTORA Works
              </a>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <Calendar className="h-6 w-6 text-indigo-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Guest Discovery</h2>
            <p className="mt-1 text-sm text-slate-600">
              Customers browse and book tickets without needing to register or log in.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Verified Organizers</h2>
            <p className="mt-1 text-sm text-slate-600">
              Every organizer is verified before going live, and team members only see
              what their role allows.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <Ticket className="h-6 w-6 text-indigo-600" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">Platform Governance</h2>
            <p className="mt-1 text-sm text-slate-600">
              Administrators oversee event approvals, compliance, and platform operations.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}