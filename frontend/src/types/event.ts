export type EventStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "APPROVED"
  | "PUBLISHED"
  | "REJECTED"
  | "SUSPENDED"
  | "CANCELLED"
  | "COMPLETED";

export type SeatingMode = "GENERAL_ADMISSION" | "RESERVED_SEATING" | "HYBRID";

export type EventMediaType = "POSTER" | "COVER" | "GALLERY";

export interface EventCategory {
  id: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
}

export interface EventType {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  active: boolean;
}

export interface EventMedia {
  id: string;
  mediaType: EventMediaType;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  sortOrder: number;
  createdAt: string;
}

export interface EventDocument {
  id: string;
  documentType: string;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
}

export interface OrganizerEvent {
  id: string;
  organizerId: string;
  organizerName: string;
  categoryId: string;
  categoryName: string;
  eventTypeId: string;
  eventTypeCode: string;
  eventTypeName: string;
  customEventTypeLabel: string | null;
  title: string;
  slug: string;
  description: string;
  language: string;
  tags: string[];
  startAt: string;
  endAt: string;
  timezone: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  seatingMode: SeatingMode;
  initialTicketSetup: string | null;
  registrationRequirements: string | null;
  status: EventStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  latestReviewNotes: string | null;
  media: EventMedia[];
  documents: EventDocument[];
  createdAt: string;
  updatedAt: string;
}

export type EventReviewAction =
  | "SUBMITTED"
  | "RESUBMITTED"
  | "APPROVED"
  | "PUBLISHED"
  | "REJECTED"
  | "CHANGES_REQUESTED";

export interface EventReview {
  id: string;
  eventId: string;
  actorUserId: string;
  actorName: string;
  actorEmail: string;
  action: EventReviewAction;
  reason: string | null;
  notes: string | null;
  createdAt: string;
}

export interface AdminEventReviewQueueItem {
  eventId: string;
  title: string;
  slug: string;
  organizerId: string;
  organizerName: string;
  categoryName: string;
  eventTypeName: string;
  customEventTypeLabel: string | null;
  city: string;
  country: string;
  startAt: string;
  status: EventStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
}

export interface AdminReviewDashboardSummary {
  pendingReviewCount: number;
  approvedCount: number;
  publishedCount: number;
  rejectedCount: number;
  changesRequestedCount: number;
  events: AdminEventReviewQueueItem[];
}

export interface AdminEventReviewDetail {
  event: OrganizerEvent;
  organizerUserId: string;
  organizerEmail: string;
  organizerPhone: string;
  organizerCity: string;
  organizerCountry: string;
  organizerStatus: string;
  reviewHistory: EventReview[];
}

export interface ReviewDecisionPayload {
  reason?: string;
  notes?: string;
  publishImmediately?: boolean;
}

export interface SaveEventPayload {
  title: string;
  description: string;
  categoryId: string;
  eventTypeId: string;
  customEventTypeLabel?: string | null;
  language: string;
  tags: string[];
  startAt: string;
  endAt: string;
  timezone: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
  seatingMode: SeatingMode;
  initialTicketSetup?: string | null;
  registrationRequirements?: string | null;
}

export interface PublicEventSummary {
  id: string;
  title: string;
  slug: string;
  categoryName: string;
  eventTypeName: string;
  customEventTypeLabel: string | null;
  startAt: string;
  endAt: string;
  timezone: string;
  venueName: string;
  city: string;
  country: string;
  seatingMode: SeatingMode;
  posterMediaId: string | null;
}

export interface PublicEventDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  organizerName: string;
  categoryName: string;
  eventTypeName: string;
  customEventTypeLabel: string | null;
  language: string;
  tags: string[];
  startAt: string;
  endAt: string;
  timezone: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  seatingMode: SeatingMode;
  initialTicketSetup: string | null;
  registrationRequirements: string | null;
  media: EventMedia[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface PublicEventSearchParams {
  query?: string;
  categoryId?: string;
  eventTypeId?: string;
  city?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "date" | "latest";
  page?: number;
  size?: number;
}
