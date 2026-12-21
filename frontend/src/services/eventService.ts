import { apiClient } from "./apiClient";
import type {
  EventCategory,
  EventDocument,
  EventMedia,
  EventMediaType,
  EventReview,
  EventType,
  OrganizerEvent,
  PageResponse,
  PublicEventDetail,
  PublicEventSearchParams,
  PublicEventSummary,
  SaveEventPayload
} from "../types/event";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export function getPublicEventMediaUrl(slug: string, mediaId: string): string {
  return `${apiBaseUrl}/api/v1/public/events/${encodeURIComponent(slug)}/media/${mediaId}`;
}

export async function listPublicCategories(): Promise<EventCategory[]> {
  const { data } = await apiClient.get<EventCategory[]>("/api/v1/public/categories");
  return data;
}

export async function listPublicEventTypes(): Promise<EventType[]> {
  const { data } = await apiClient.get<EventType[]>("/api/v1/public/event-types");
  return data;
}

export async function searchPublicEvents(
  params: PublicEventSearchParams
): Promise<PageResponse<PublicEventSummary>> {
  const cleanParams: Record<string, string | number> = {};
  if (params.query?.trim()) cleanParams.query = params.query.trim();
  if (params.categoryId) cleanParams.categoryId = params.categoryId;
  if (params.eventTypeId) cleanParams.eventTypeId = params.eventTypeId;
  if (params.city?.trim()) cleanParams.city = params.city.trim();
  if (params.dateFrom) cleanParams.dateFrom = params.dateFrom;
  if (params.dateTo) cleanParams.dateTo = params.dateTo;
  if (params.sortBy) cleanParams.sortBy = params.sortBy;
  if (params.page !== undefined) cleanParams.page = params.page;
  if (params.size !== undefined) cleanParams.size = params.size;

  const { data } = await apiClient.get<PageResponse<PublicEventSummary>>("/api/v1/public/events", {
    params: cleanParams
  });
  return data;
}

export async function getPublicEventBySlug(slug: string): Promise<PublicEventDetail> {
  const { data } = await apiClient.get<PublicEventDetail>(
    `/api/v1/public/events/${encodeURIComponent(slug)}`
  );
  return data;
}

export async function listOrganizerEvents(): Promise<OrganizerEvent[]> {
  const { data } = await apiClient.get<OrganizerEvent[]>("/api/v1/organizer/events");
  return data;
}

export async function getOrganizerEvent(eventId: string): Promise<OrganizerEvent> {
  const { data } = await apiClient.get<OrganizerEvent>(`/api/v1/organizer/events/${eventId}`);
  return data;
}

export async function createOrganizerEvent(payload: SaveEventPayload): Promise<OrganizerEvent> {
  const { data } = await apiClient.post<OrganizerEvent>("/api/v1/organizer/events", payload);
  return data;
}

export async function updateOrganizerEvent(
  eventId: string,
  payload: SaveEventPayload
): Promise<OrganizerEvent> {
  const { data } = await apiClient.put<OrganizerEvent>(
    `/api/v1/organizer/events/${eventId}`,
    payload
  );
  return data;
}

export async function deleteOrganizerEventDraft(eventId: string): Promise<void> {
  await apiClient.delete(`/api/v1/organizer/events/${eventId}`);
}

export async function duplicateOrganizerEvent(eventId: string): Promise<OrganizerEvent> {
  const { data } = await apiClient.post<OrganizerEvent>(
    `/api/v1/organizer/events/${eventId}/duplicate`
  );
  return data;
}

export async function submitOrganizerEventForReview(eventId: string): Promise<OrganizerEvent> {
  const { data } = await apiClient.post<OrganizerEvent>(
    `/api/v1/organizer/events/${eventId}/submit`
  );
  return data;
}

export async function resubmitOrganizerEvent(
  eventId: string,
  notes?: string
): Promise<OrganizerEvent> {
  const { data } = await apiClient.post<OrganizerEvent>(
    `/api/v1/organizer/events/${eventId}/resubmit`,
    { notes }
  );
  return data;
}

export async function getOrganizerEventReviews(eventId: string): Promise<EventReview[]> {
  const { data } = await apiClient.get<EventReview[]>(
    `/api/v1/organizer/events/${eventId}/reviews`
  );
  return data;
}

export async function uploadEventMedia(
  eventId: string,
  mediaType: EventMediaType,
  file: File
): Promise<EventMedia> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.post<EventMedia>(
    `/api/v1/organizer/events/${eventId}/media`,
    formData,
    {
      params: { mediaType },
      headers: { "Content-Type": "multipart/form-data" }
    }
  );
  return data;
}

export async function deleteEventMedia(eventId: string, mediaId: string): Promise<void> {
  await apiClient.delete(`/api/v1/organizer/events/${eventId}/media/${mediaId}`);
}

export async function fetchOrganizerEventMediaBlobUrl(
  eventId: string,
  mediaId: string
): Promise<string> {
  const { data } = await apiClient.get<Blob>(
    `/api/v1/organizer/events/${eventId}/media/${mediaId}/content`,
    { responseType: "blob" }
  );
  return URL.createObjectURL(data);
}

export async function uploadEventDocument(
  eventId: string,
  documentType: string,
  file: File
): Promise<EventDocument> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.post<EventDocument>(
    `/api/v1/organizer/events/${eventId}/documents`,
    formData,
    {
      params: { documentType },
      headers: { "Content-Type": "multipart/form-data" }
    }
  );
  return data;
}

export async function downloadEventDocument(
  eventId: string,
  docId: string,
  filename: string
): Promise<void> {
  const { data } = await apiClient.get<Blob>(
    `/api/v1/organizer/events/${eventId}/documents/${docId}/download`,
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
