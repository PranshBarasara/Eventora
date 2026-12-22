import type { SeatingMode } from "./event";

export type LayoutMode = "STANDARD_GRID" | "CUSTOM_ROWS";
export type EventSeatStatus = "AVAILABLE" | "RESERVED" | "SOLD" | "BLOCKED";

export interface Venue {
  id: string;
  organizerId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string | null;
  capacity: number;
  facilities: string[];
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveVenuePayload {
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string | null;
  capacity: number;
  facilities: string[];
  latitude?: number | null;
  longitude?: number | null;
}

export interface SeatDto {
  id: string;
  seatNumber: number;
  seatLabel: string;
  seatCategory: string;
  accessible: boolean;
  blocked: boolean;
  aisleAfter: boolean;
  status: EventSeatStatus;
}

export interface SeatRowDto {
  id: string;
  rowLabel: string;
  displayOrder: number;
  seatCount: number;
  seats: SeatDto[];
}

export interface SeatSectionDto {
  id: string;
  name: string;
  displayOrder: number;
  rows: SeatRowDto[];
}

export interface SeatingLayout {
  id: string;
  venueId: string;
  venueName: string;
  name: string;
  versionNumber: number;
  layoutMode: LayoutMode;
  stageLabel: string;
  published: boolean;
  publishedAt: string | null;
  totalSeats: number;
  sections: SeatSectionDto[];
}

export interface CreateLayoutPayload {
  name: string;
  layoutMode: LayoutMode;
  stageLabel?: string;
}

export interface GenerateGridPayload {
  sectionName: string;
  rowCount: number;
  columnsPerRow: number;
  seatCategory?: string;
  blockedSeatLabels?: string[];
  accessibleSeatLabels?: string[];
}

export interface CustomRowInput {
  rowLabel: string;
  seatCount: number;
  seatCategory?: string;
  blockedSeatNumbers?: number[];
  accessibleSeatNumbers?: number[];
  aisleAfterSeatNumbers?: number[];
}

export interface CustomSectionInput {
  name: string;
  rows: CustomRowInput[];
}

export interface SaveCustomRowsPayload {
  stageLabel?: string;
  sections: CustomSectionInput[];
}

export interface PublicEventSeating {
  eventId: string;
  eventTitle: string;
  seatingMode: SeatingMode;
  layout: SeatingLayout | null;
}
