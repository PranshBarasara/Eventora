import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Eye, FileWarning, Globe, XCircle } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import { useAuth } from "../../features/auth/AuthContext";
import { getAdminReviewQueue } from "../../services/adminReviewService";
import type { EventStatus } from "../../types/event";

const STATUS_TABS: { label: string; value?: EventStatus }[] = [
  { label: "All Submissions", value: undefined },
  { label: "Pending Review", value: "PENDING_REVIEW" },
  { label: "Changes Requested", value: "CHANGES_REQUESTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Rejected", value: "REJECTED" }
];

export function AdminDashboardPage() {
  const { profile } = useAuth();
  const [statusFilter, setStatusFilter] = useState<EventStatus | undefined>(undefined);

  const queueQuery = useQuery({
    queryKey: ["admin-event-reviews", statusFilter ?? "ALL"],
    queryFn: () => getAdminReviewQueue(statusFilter)
  });

  const data = queueQuery.data;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold text-slate-900">Event Verification &amp; Review</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as {profile?.fullName} ({profile?.email})
          </p>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pending Review</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.pendingReviewCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Changes Requested</span>
              <FileWarning className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.changesRequestedCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Approved</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.approvedCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Published</span>
              <Globe className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.publishedCount ?? 0}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Rejected</span>
              <XCircle className="h-4 w-4 text-red-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {data?.rejectedCount ?? 0}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {queueQuery.isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading event review queue...
          </div>
        ) : queueQuery.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Unable to load event review queue.
          </div>
        ) : (data?.events.length ?? 0) === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
            No event submissions match the selected filter.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Organizer</th>
                  <th className="px-4 py-3">Category / Type</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data?.events.map((item) => (
                  <tr key={item.eventId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500">
                        {item.city}, {item.country}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{item.organizerName}</td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{item.categoryName}</div>
                      <div className="text-xs text-slate-500">
                        {item.customEventTypeLabel || item.eventTypeName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(item.status)}>{item.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/events/${item.eventId}/review`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
