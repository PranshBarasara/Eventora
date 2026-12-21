import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileWarning,
  Globe,
  MapPin,
  XCircle
} from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { StatusBadge, statusToTone } from "../../components/StatusBadge";
import {
  approveAdminEvent,
  downloadAdminEventDocument,
  fetchAdminEventMediaBlobUrl,
  getAdminEventReviewDetail,
  publishAdminEvent,
  rejectAdminEvent,
  requestChangesAdminEvent
} from "../../services/adminReviewService";

type DecisionModalType = "APPROVE" | "REJECT" | "CHANGES" | null;

export function AdminEventReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [modal, setModal] = useState<DecisionModalType>(null);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["admin-event-review-detail", id],
    queryFn: () => getAdminEventReviewDetail(id!),
    enabled: Boolean(id)
  });

  const detail = detailQuery.data;
  const event = detail?.event;

  useEffect(() => {
    let activeUrl: string | null = null;
    const poster = event?.media.find((m) => m.mediaType === "POSTER");
    if (event && poster) {
      fetchAdminEventMediaBlobUrl(event.id, poster.id)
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

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-event-review-detail", id] });
    queryClient.invalidateQueries({ queryKey: ["admin-event-reviews"] });
  };

  const approveMutation = useMutation({
    mutationFn: () => approveAdminEvent(id!, { notes, publishImmediately }),
    onSuccess: () => {
      setModal(null);
      setNotes("");
      setReason("");
      setActionError(null);
      invalidate();
    },
    onError: (err: unknown) => {
      setActionError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Failed to approve event."
      );
    }
  });

  const publishMutation = useMutation({
    mutationFn: () => publishAdminEvent(id!, {}),
    onSuccess: () => {
      setActionError(null);
      invalidate();
    },
    onError: (err: unknown) => {
      setActionError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Failed to publish event."
      );
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => rejectAdminEvent(id!, { reason, notes }),
    onSuccess: () => {
      setModal(null);
      setNotes("");
      setReason("");
      setActionError(null);
      invalidate();
    },
    onError: (err: unknown) => {
      setActionError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Rejection reason or notes are required."
      );
    }
  });

  const changesMutation = useMutation({
    mutationFn: () => requestChangesAdminEvent(id!, { reason, notes }),
    onSuccess: () => {
      setModal(null);
      setNotes("");
      setReason("");
      setActionError(null);
      invalidate();
    },
    onError: (err: unknown) => {
      setActionError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          "Remarks describing required changes are required."
      );
    }
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Review Queue
          </Link>

          {event && (
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={statusToTone(event.status)}>{event.status}</StatusBadge>
              {event.status === "PENDING_REVIEW" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setModal("APPROVE");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setModal("CHANGES");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <FileWarning className="h-3.5 w-3.5" />
                    Request Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setModal("REJECT");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </>
              )}
              {event.status === "APPROVED" && (
                <button
                  type="button"
                  onClick={() => publishMutation.mutate()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Publish Event
                </button>
              )}
            </div>
          )}
        </div>

        {actionError && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}

        {detailQuery.isLoading ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading event submission...
          </div>
        ) : !detail || !event ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Event submission not found.
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
                {posterUrl && (
                  <img
                    src={posterUrl}
                    alt={`${event.title} poster`}
                    className="h-64 w-full rounded-md object-cover border border-slate-200"
                  />
                )}
                <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded bg-indigo-50 px-2.5 py-1 text-indigo-700">
                    {event.categoryName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-800">
                    {event.eventTypeCode === "OTHER" && event.customEventTypeLabel
                      ? `${event.eventTypeName}: ${event.customEventTypeLabel}`
                      : event.eventTypeName}
                  </span>
                  <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-700">
                    {event.seatingMode}
                  </span>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line">{event.description}</p>
                <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 text-sm text-slate-700">
                  <div className="flex items-start gap-2">
                    <Calendar className="mt-0.5 h-4 w-4 text-slate-400" />
                    <div>
                      <div className="font-semibold text-slate-900">Schedule</div>
                      <div className="text-xs">
                        {new Date(event.startAt).toLocaleString()} –{" "}
                        {new Date(event.endAt).toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500">Timezone: {event.timezone}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-slate-400" />
                    <div>
                      <div className="font-semibold text-slate-900">{event.venueName}</div>
                      <div className="text-xs">
                        {event.address}, {event.city}, {event.state}, {event.country}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-semibold text-slate-900 mb-3">
                  Supporting Documents ({event.documents.length})
                </h2>
                {event.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">No supporting documents uploaded.</p>
                ) : (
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
                            downloadAdminEventDocument(event.id, doc.id, doc.originalFilename)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 text-sm">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Building2 className="h-4 w-4 text-indigo-600" />
                  Organizer Profile
                </div>
                <div className="text-xs space-y-1 text-slate-600">
                  <div className="font-semibold text-slate-800">{event.organizerName}</div>
                  <div>Email: {detail.organizerEmail}</div>
                  <div>Phone: {detail.organizerPhone}</div>
                  <div>
                    Location: {detail.organizerCity}, {detail.organizerCountry}
                  </div>
                  <div className="pt-1">
                    <StatusBadge tone={statusToTone(detail.organizerStatus)}>
                      {detail.organizerStatus}
                    </StatusBadge>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">Review Audit History</h2>
                {detail.reviewHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">No review actions recorded yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {detail.reviewHistory.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{item.action}</span>
                          <span className="text-[11px] text-slate-500">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-slate-600">By: {item.actorName}</div>
                        {item.reason && (
                          <div className="text-slate-800">
                            <span className="font-medium">Reason:</span> {item.reason}
                          </div>
                        )}
                        {item.notes && <div className="text-slate-700">{item.notes}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {modal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          >
            <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                {modal === "APPROVE"
                  ? "Approve Event Submission"
                  : modal === "REJECT"
                    ? "Reject Event Submission"
                    : "Request Changes"}
              </h2>

              {modal !== "APPROVE" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Reason / Summary *
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Concise summary of the decision"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {modal === "APPROVE" ? "Approval Notes (optional)" : "Detailed Remarks *"}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide feedback for the organizer..."
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {modal === "APPROVE" && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={publishImmediately}
                    onChange={(e) => setPublishImmediately(e.target.checked)}
                  />
                  Publish event immediately upon approval
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (modal === "APPROVE") approveMutation.mutate();
                    else if (modal === "REJECT") rejectMutation.mutate();
                    else changesMutation.mutate();
                  }}
                  className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
