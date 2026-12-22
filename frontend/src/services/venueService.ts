import { apiClient } from "./apiClient";
import type {
  CreateLayoutPayload,
  GenerateGridPayload,
  PublicEventSeating,
  SaveCustomRowsPayload,
  SaveVenuePayload,
  SeatDto,
  SeatingLayout,
  Venue
} from "../types/venue";

export async function listOrganizerVenues(): Promise<Venue[]> {
  const { data } = await apiClient.get<Venue[]>("/api/v1/organizer/venues");
  return data;
}

export async function getOrganizerVenue(venueId: string): Promise<Venue> {
  const { data } = await apiClient.get<Venue>(`/api/v1/organizer/venues/${venueId}`);
  return data;
}

export async function createOrganizerVenue(payload: SaveVenuePayload): Promise<Venue> {
  const { data } = await apiClient.post<Venue>("/api/v1/organizer/venues", payload);
  return data;
}

export async function updateOrganizerVenue(
  venueId: string,
  payload: SaveVenuePayload
): Promise<Venue> {
  const { data } = await apiClient.put<Venue>(`/api/v1/organizer/venues/${venueId}`, payload);
  return data;
}

export async function listVenueLayouts(venueId: string): Promise<SeatingLayout[]> {
  const { data } = await apiClient.get<SeatingLayout[]>(
    `/api/v1/organizer/venues/${venueId}/layouts`
  );
  return data;
}

export async function createVenueLayout(
  venueId: string,
  payload: CreateLayoutPayload
): Promise<SeatingLayout> {
  const { data } = await apiClient.post<SeatingLayout>(
    `/api/v1/organizer/venues/${venueId}/layouts`,
    payload
  );
  return data;
}

export async function generateGridLayout(
  layoutId: string,
  payload: GenerateGridPayload
): Promise<SeatingLayout> {
  const { data } = await apiClient.post<SeatingLayout>(
    `/api/v1/organizer/layouts/${layoutId}/generate-grid`,
    payload
  );
  return data;
}

export async function saveCustomRowsLayout(
  layoutId: string,
  payload: SaveCustomRowsPayload
): Promise<SeatingLayout> {
  const { data } = await apiClient.put<SeatingLayout>(
    `/api/v1/organizer/layouts/${layoutId}/rows`,
    payload
  );
  return data;
}

export async function publishLayoutVersion(layoutId: string): Promise<SeatingLayout> {
  const { data } = await apiClient.post<SeatingLayout>(
    `/api/v1/organizer/layouts/${layoutId}/publish-version`
  );
  return data;
}

export async function createNewLayoutVersion(layoutId: string): Promise<SeatingLayout> {
  const { data } = await apiClient.post<SeatingLayout>(
    `/api/v1/organizer/layouts/${layoutId}/new-version`
  );
  return data;
}

export async function attachLayoutToEvent(
  eventId: string,
  layoutId: string
): Promise<PublicEventSeating> {
  const { data } = await apiClient.put<PublicEventSeating>(
    `/api/v1/organizer/events/${eventId}/seating-layout`,
    null,
    { params: { layoutId } }
  );
  return data;
}

export async function getPublicEventSeating(eventId: string): Promise<PublicEventSeating> {
  const { data } = await apiClient.get<PublicEventSeating>(
    `/api/v1/public/events/${eventId}/seating`
  );
  return data;
}

export async function getPublicAvailableSeats(eventId: string): Promise<SeatDto[]> {
  const { data } = await apiClient.get<SeatDto[]>(
    `/api/v1/public/events/${eventId}/available-seats`
  );
  return data;
}
