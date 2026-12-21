import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventWizard } from "../features/events/EventWizard";
import { PublicEventsPage } from "../pages/public/PublicEventsPage";
import * as eventService from "../services/eventService";

vi.mock("../features/auth/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: false,
    profile: null,
    hasRole: () => false,
    hasAnyRole: () => false,
    logout: vi.fn()
  })
}));

describe("Phase 3 Event Management UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders event types and shows custom input when Other is selected", async () => {
    vi.spyOn(eventService, "listPublicCategories").mockResolvedValue([
      { id: "cat-1", code: "TECHNOLOGY", name: "Technology", description: "Tech", active: true }
    ]);
    vi.spyOn(eventService, "listPublicEventTypes").mockResolvedValue([
      { id: "type-1", code: "TECH_FEST", name: "Tech Fest", sortOrder: 3, active: true },
      { id: "type-other", code: "OTHER", name: "Other", sortOrder: 14, active: true }
    ]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <EventWizard />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const select = await screen.findByLabelText(/^Event Type \*/i);
    await waitFor(() => expect(screen.getByRole("option", { name: "Other" })).toBeInTheDocument());

    fireEvent.change(select, { target: { value: "type-other" } });
    expect(screen.getByLabelText(/Custom Event Type Name/i)).toBeInTheDocument();
  });

  it("renders published events on the public discovery page", async () => {
    vi.spyOn(eventService, "listPublicCategories").mockResolvedValue([
      { id: "cat-1", code: "MUSIC", name: "Music", description: "Music", active: true }
    ]);
    vi.spyOn(eventService, "listPublicEventTypes").mockResolvedValue([
      { id: "type-4", code: "CONCERT", name: "Concert", sortOrder: 4, active: true }
    ]);
    vi.spyOn(eventService, "searchPublicEvents").mockResolvedValue({
      content: [
        {
          id: "evt-1",
          title: "Sunset Symphony Live",
          slug: "sunset-symphony-live",
          categoryName: "Music",
          eventTypeName: "Concert",
          customEventTypeLabel: null,
          startAt: "2027-02-15T14:00:00Z",
          endAt: "2027-02-15T18:00:00Z",
          timezone: "Asia/Kolkata",
          venueName: "Open Air Arena",
          city: "Bengaluru",
          country: "India",
          seatingMode: "GENERAL_ADMISSION",
          posterMediaId: null
        }
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 12,
      first: true,
      last: true
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <PublicEventsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Sunset Symphony Live")).toBeInTheDocument();
    expect(screen.getByText(/Open Air Arena, Bengaluru/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Details/i })).toHaveAttribute(
      "href",
      "/events/sunset-symphony-live"
    );
  });
});
