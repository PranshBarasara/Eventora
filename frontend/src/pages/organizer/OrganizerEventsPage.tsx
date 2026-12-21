import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Copy, Eye, Pencil, Send, Trash2 } from "lucide-react";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import {
  deleteOrganizerEventDraft,
  duplicateOrganizerEvent,
  listOrganizerEvents,
  submitOrganizerEventForReview
} from "../../services/eventService";

export function OrganizerEventsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const eventsQuery = useQuery({
    queryKey: ["organizer-events"],
    queryFn: listOrganizerEvents
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateOrganizerEvent,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
      navigate(`/organizer/events/${created.id}/edit`);
    },
    onError: () => setActionError("Unable to duplicate event.")
  });

  const submitMutation = useMutation({
    mutationFn: submitOrganizerEventForReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
    },
    onError: () => setActionError("Unable to submit event for review.")
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrganizerEventDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
    },
    onError: () => setActionError("Only draft events can be deleted.")
  });

  const events = eventsQuery.data ?? [];

  return (
    <OrganizerLayout
      title="Events"
      subtitle="Create, edit, preview, and submit your events for platform verification."
    >
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {events.length} {events.length === 1 ? "event" : "events"} in your organization
        </p>
        <Link
          to="/organizer/events/create"
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <CalendarPlus className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      {actionError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {eventsQuery.isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading your events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">No events yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Start by creating your first event draft using the multi-step wizard.
          </p>
          <Link
            to="/organizer/events/create"
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <CalendarPlus className="h-4 w-4" />
            Create Your First Event
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Category / Type</th>
                <th className="px-4 py-3">Schedule &amp; City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((event) => {
                const canEdit =
                  event.status === "DRAFT" ||
                  event.status === "CHANGES_REQUESTED" ||
                  event.status === "REJECTED";
                const canSubmit =
                  event.status === "DRAFT" || event.status === "CHANGES_REQUESTED";

                return (
                  <tr key={event.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{event.title}</div>
                      <div className="text-xs text-slate-500">{event.seatingMode}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{event.categoryName}</div>
                      <div className="text-xs text-slate-500">
                        {event.eventTypeCode === "OTHER" && event.customEventTypeLabel
                          ? `${event.eventTypeName}: ${event.customEventTypeLabel}`
                          : event.eventTypeName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <div>{new Date(event.startAt).toLocaleString()}</div>
                      <div>
                        {event.city}, {event.country}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={statusToTone(event.status)}>{event.status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/organizer/events/${event.id}`}
                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Preview"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {canEdit && (
                          <Link
                            to={`/organizer/events/${event.id}/edit`}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => duplicateMutation.mutate(event.id)}
                          className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          title="Duplicate"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        {canSubmit && (
                          <button
                            type="button"
                            onClick={() => submitMutation.mutate(event.id)}
                            className="rounded p-1.5 text-indigo-600 hover:bg-indigo-50"
                            title="Submit for review"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        )}
                        {event.status === "DRAFT" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete draft "${event.title}"?`)) {
                                deleteMutation.mutate(event.id);
                              }
                            }}
                            className="rounded p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete draft"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </OrganizerLayout>
  );
}
