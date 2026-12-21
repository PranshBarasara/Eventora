import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Calendar, Copy, Download, MapPin, Pencil, Send, Trash2 } from "lucide-react";
import { OrganizerLayout } from "../../layouts/OrganizerLayout";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import {
  deleteOrganizerEventDraft,
  downloadEventDocument,
  duplicateOrganizerEvent,
  fetchOrganizerEventMediaBlobUrl,
  getOrganizerEvent,
  getOrganizerEventReviews,
  resubmitOrganizerEvent,
  submitOrganizerEventForReview
} from "../../services/eventService";

export function OrganizerEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ["organizer-event", id],
    queryFn: () => getOrganizerEvent(id!),
    enabled: Boolean(id)
  });

  const reviewsQuery = useQuery({
    queryKey: ["organizer-event-reviews", id],
    queryFn: () => getOrganizerEventReviews(id!),
    enabled: Boolean(id)
  });

  const event = eventQuery.data;
  const reviews = reviewsQuery.data ?? [];

  useEffect(() => {
    let activeUrl: string | null = null;
    const poster = event?.media.find((m) => m.mediaType === "POSTER");
    if (event && poster) {
      fetchOrganizerEventMediaBlobUrl(event.id, poster.id)
        .then((url) => {
          activeUrl = url;
          setPosterUrl(url);
        })
        .catch(() => setPosterUrl(null));
    } else {
      setPosterUrl(null);
    }
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [event]);

  const submitMutation = useMutation({
    mutationFn: () =>
      event?.status === "CHANGES_REQUESTED"
        ? resubmitOrganizerEvent(event.id)
        : submitOrganizerEventForReview(event!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-event", id] });
      queryClient.invalidateQueries({ queryKey: ["organizer-event-reviews", id] });
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
    }
  });

  const duplicateMutation = useMutation({
    mutationFn: duplicateOrganizerEvent,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
      navigate(`/organizer/events/${created.id}/edit`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrganizerEventDraft,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizer-events"] });
      navigate("/organizer/events");
    }
  });

  const canEdit =
    event &&
    (event.status === "DRAFT" ||
      event.status === "CHANGES_REQUESTED" ||
      event.status === "REJECTED");
  const canSubmit =
    event && (event.status === "DRAFT" || event.status === "CHANGES_REQUESTED");

  return (
    <OrganizerLayout
      title={event ? event.title : "Event Preview"}
      subtitle={event ? `Slug: ${event.slug}` : undefined}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/organizer/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        {event && (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={statusToTone(event.status)}>{event.status}</StatusBadge>
            {canEdit && (
              <Link
                to={`/organizer/events/${event.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            )}
            <button
              type="button"
              onClick={() => duplicateMutation.mutate(event.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicate
            </button>
            {canSubmit && (
              <button
                type="button"
                onClick={() => submitMutation.mutate()}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Send className="h-3.5 w-3.5" />
                {event.status === "CHANGES_REQUESTED" ? "Resubmit for Review" : "Submit for Review"}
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
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Draft
              </button>
            )}
          </div>
        )}
      </div>

      {eventQuery.isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading event preview...
        </div>
      ) : !event ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Event not found.
        </div>
      ) : (
        <div className="space-y-6">
          {(event.status === "CHANGES_REQUESTED" || event.status === "REJECTED") &&
            event.latestReviewNotes && (
              <div
                className={`rounded-lg border p-4 text-sm ${
                  event.status === "REJECTED"
                    ? "border-red-200 bg-red-50 text-red-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <div className="font-semibold">
                  {event.status === "REJECTED"
                    ? "Event Rejected — Admin Feedback"
                    : "Changes Requested by Admin"}
                </div>
                <p className="mt-1 whitespace-pre-line">{event.latestReviewNotes}</p>
              </div>
            )}

          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            {posterUrl && (
              <img
                src={posterUrl}
                alt={`${event.title} poster`}
                className="h-64 w-full rounded-md object-cover border border-slate-200"
              />
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                {event.categoryName}
              </span>
              <span className="rounded bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                {event.eventTypeCode === "OTHER" && event.customEventTypeLabel
                  ? `${event.eventTypeName}: ${event.customEventTypeLabel}`
                  : event.eventTypeName}
              </span>
              <span className="rounded bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                {event.seatingMode}
              </span>
            </div>

            <p className="text-sm text-slate-700 whitespace-pre-line">{event.description}</p>

            <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 text-sm text-slate-700">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <div className="font-semibold text-slate-900">Schedule</div>
                  <div>
                    {new Date(event.startAt).toLocaleString()} –{" "}
                    {new Date(event.endAt).toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500">Time zone: {event.timezone}</div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <div className="font-semibold text-slate-900">{event.venueName}</div>
                  <div>
                    {event.address}, {event.city}, {event.state}, {event.country}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {event.documents.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Supporting Documents
              </h2>
              <ul className="divide-y divide-slate-200">
                {event.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700">
                        {doc.documentType}
                      </span>
                      <span>{doc.originalFilename}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadEventDocument(event.id, doc.id, doc.originalFilename)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {reviews.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Review History</h2>
              <ul className="space-y-2.5">
                {reviews.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{rev.action}</span>
                      <span className="text-slate-500">
                        {new Date(rev.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {rev.reason && <div className="mt-1 text-slate-800">{rev.reason}</div>}
                    {rev.notes && <div className="mt-0.5 text-slate-600">{rev.notes}</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </OrganizerLayout>
  );
}
