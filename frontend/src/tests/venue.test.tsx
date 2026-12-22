import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SeatMapPreview } from "../components/SeatMapPreview";
import { OrganizerVenuesPage } from "../pages/organizer/OrganizerVenuesPage";
import * as venueService from "../services/venueService";

vi.mock("../features/auth/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    profile: {
      id: "org-1",
      email: "org@eventora.local",
      fullName: "Venue Owner",
      roles: ["ORGANIZER"],
      status: "ACTIVE"
    },
    hasRole: (r: string) => r === "ORGANIZER",
    hasAnyRole: (roles: string[]) => roles.includes("ORGANIZER"),
    logout: vi.fn()
  })
}));

describe("Phase 5 Venue & Seating UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders organizer venues list with layout management link", async () => {
    vi.spyOn(venueService, "listOrganizerVenues").mockResolvedValue([
      {
        id: "ven-1",
        organizerId: "org-1",
        name: "Grand Symphony Hall",
        address: "10 Palace Road",
        city: "Bengaluru",
        state: "Karnataka",
        country: "India",
        postalCode: "560001",
        capacity: 500,
        facilities: ["Parking", "Wheelchair Access"],
        latitude: null,
        longitude: null,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z"
      }
    ]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <OrganizerVenuesPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Grand Symphony Hall")).toBeInTheDocument();
    expect(screen.getByText(/Capacity: 500/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Manage Seating Layouts/i })).toHaveAttribute(
      "href",
      "/organizer/venues/ven-1/layouts"
    );
  });

  it("renders SeatMapPreview with unequal custom rows and stage label", () => {
    render(
      <SeatMapPreview
        layout={{
          id: "lay-1",
          venueId: "ven-1",
          venueName: "Grand Symphony Hall",
          name: "Custom Hall",
          versionNumber: 1,
          layoutMode: "CUSTOM_ROWS",
          stageLabel: "CONCERT STAGE",
          published: true,
          publishedAt: "2026-12-01T00:00:00Z",
          totalSeats: 3,
          sections: [
            {
              id: "sec-1",
              name: "Main Floor",
              displayOrder: 0,
              rows: [
                {
                  id: "r-1",
                  rowLabel: "A",
                  displayOrder: 0,
                  seatCount: 1,
                  seats: [
                    {
                      id: "s-1",
                      seatNumber: 1,
                      seatLabel: "A1",
                      seatCategory: "VIP",
                      accessible: true,
                      blocked: false,
                      aisleAfter: false,
                      status: "AVAILABLE"
                    }
                  ]
                },
                {
                  id: "r-2",
                  rowLabel: "B",
                  displayOrder: 1,
                  seatCount: 2,
                  seats: [
                    {
                      id: "s-2",
                      seatNumber: 1,
                      seatLabel: "B1",
                      seatCategory: "STANDARD",
                      accessible: false,
                      blocked: false,
                      aisleAfter: false,
                      status: "RESERVED"
                    },
                    {
                      id: "s-3",
                      seatNumber: 2,
                      seatLabel: "B2",
                      seatCategory: "STANDARD",
                      accessible: false,
                      blocked: true,
                      aisleAfter: false,
                      status: "BLOCKED"
                    }
                  ]
                }
              ]
            }
          ]
        }}
      />
    );

    expect(screen.getByText("CONCERT STAGE")).toBeInTheDocument();
    expect(screen.getByText("A1*")).toBeInTheDocument();
    expect(screen.getByText("B1")).toBeInTheDocument();
    expect(screen.getByText("B2")).toBeInTheDocument();
  });
});
