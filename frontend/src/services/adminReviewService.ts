import { apiClient } from "./apiClient";
import type {
  AdminEventReviewDetail,
  AdminReviewDashboardSummary,
  EventStatus,
  ReviewDecisionPayload
} from "../types/event";

export async function getAdminReviewQueue(
  status?: EventStatus
): Promise<AdminReviewDashboardSummary> {
  const { data } = await apiClient.get<AdminReviewDashboardSummary>("/api/v1/admin/event-reviews", {
    params: status ? { status } : undefined
  });
  return data;
}

export async function getAdminEventReviewDetail(
  eventId: string
): Promise<AdminEventReviewDetail> {
  const { data } = await apiClient.get<AdminEventReviewDetail>(
    `/api/v1/admin/events/${eventId}/review`
  );
  return data;
}

export async function approveAdminEvent(
  eventId: string,
  payload: ReviewDecisionPayload
): Promise<AdminEventReviewDetail> {
  const { data } = await apiClient.post<AdminEventReviewDetail>(
    `/api/v1/admin/events/${eventId}/approve`,
    payload
  );
  return data;
}

export async function publishAdminEvent(
  eventId: string,
  payload: ReviewDecisionPayload = {}
): Promise<AdminEventReviewDetail> {
  const { data } = await apiClient.post<AdminEventReviewDetail>(
    `/api/v1/admin/events/${eventId}/publish`,
    payload
  );
  return data;
}

export async function rejectAdminEvent(
  eventId: string,
  payload: ReviewDecisionPayload
): Promise<AdminEventReviewDetail> {
  const { data } = await apiClient.post<AdminEventReviewDetail>(
    `/api/v1/admin/events/${eventId}/reject`,
    payload
  );
  return data;
}

export async function requestChangesAdminEvent(
  eventId: string,
  payload: ReviewDecisionPayload
): Promise<AdminEventReviewDetail> {
  const { data } = await apiClient.post<AdminEventReviewDetail>(
    `/api/v1/admin/events/${eventId}/request-changes`,
    payload
  );
  return data;
}

export async function fetchAdminEventMediaBlobUrl(
  eventId: string,
  mediaId: string
): Promise<string> {
  const { data } = await apiClient.get<Blob>(
    `/api/v1/admin/events/${eventId}/media/${mediaId}/content`,
    { responseType: "blob" }
  );
  return URL.createObjectURL(data);
}

export async function downloadAdminEventDocument(
  eventId: string,
  docId: string,
  filename: string
): Promise<void> {
  const { data } = await apiClient.get<Blob>(
    `/api/v1/admin/events/${eventId}/documents/${docId}/download`,
    { responseType: "blob" }
  );
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
